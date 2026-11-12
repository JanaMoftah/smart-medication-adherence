/**
 * Next.js API Route: AI Adherence Pattern Analytics & Coaching (FR-01, FR-02, Section 7.6)
 * Powered by Google Gemini 3.5 Flash & Multi-Dimensional Pattern Analytics.
 */

import { NextRequest, NextResponse } from "next/server";
import { generateAdherenceCoachingAI } from "@/lib/ai/adherence-analytics";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
  verifyPatientDataAccess,
} from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import type { DoseLog } from "@/types";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`adherence_insights:${auth.context.uid}`, 25, 60_000);
  if (rateLimited) return rateLimited;

  try {
    const body = await req.json();
    const lang = body?.lang === "ar" ? "ar" : "en";
    const patientUserId =
      typeof body?.patientUserId === "string" && body.patientUserId.trim()
        ? body.patientUserId.trim()
        : auth.context.uid;

    if (patientUserId !== auth.context.uid) {
      const allowed = await verifyPatientDataAccess(
        auth.context.uid,
        patientUserId,
        "VIEW_DOSE_LOGS"
      );
      if (!allowed) {
        return NextResponse.json(
          { error: "Caregiver not authorized to view dose logs." },
          { status: 403 }
        );
      }
    }

    let doseLogs: DoseLog[] = Array.isArray(body?.doseLogs) ? body.doseLogs : [];

    if (doseLogs.length === 0) {
      try {
        const snap = await adminDb
          .collection("users")
          .doc(patientUserId)
          .collection("doseLogs")
          .orderBy("scheduledDate", "desc")
          .limit(100)
          .get();

        doseLogs = snap.docs.map((doc: { id: string; data: () => Record<string, unknown> }) => ({
          id: doc.id,
          ...(doc.data() as Omit<DoseLog, "id">),
        }));
      } catch (dbErr) {
        console.warn("[api/ai/adherence-insights] Firestore dose logs lookup skipped:", dbErr);
      }
    }

    const analysis = await generateAdherenceCoachingAI(doseLogs, lang);
    return NextResponse.json(analysis);
  } catch (err) {
    console.error("[api/ai/adherence-insights] Error:", err);
    return NextResponse.json(
      { error: "Unable to synthesize adherence coaching insights." },
      { status: 500 }
    );
  }
}
