/**
 * Next.js API Route: AI Laboratory Longitudinal Trend Insights (FR-08, FR-09, FR-15)
 * Powered by Google Gemini 3.5 Flash & Deterministic Unit-Normalized Analytics.
 * Strictly adheres to non-diagnostic and non-causal clinical boundaries.
 */

import { NextRequest, NextResponse } from "next/server";
import { summarizeLabTrendsAI } from "@/lib/ai/trend-summarizer";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
  verifyPatientDataAccess,
} from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import type { LabResult } from "@/types";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`lab_trends:${auth.context.uid}`, 25, 60_000);
  if (rateLimited) return rateLimited;

  try {
    const body = await req.json();
    const testName = typeof body?.testName === "string" ? body.testName.trim() : "";
    if (!testName) {
      return NextResponse.json({ error: "Biomarker testName is required." }, { status: 400 });
    }

    const lang = body?.lang === "ar" ? "ar" : "en";
    const patientUserId =
      typeof body?.patientUserId === "string" && body.patientUserId.trim()
        ? body.patientUserId.trim()
        : auth.context.uid;

    if (patientUserId !== auth.context.uid) {
      const allowed = await verifyPatientDataAccess(
        auth.context.uid,
        patientUserId,
        "VIEW_LAB_RESULTS"
      );
      if (!allowed) {
        return NextResponse.json(
          { error: "Caregiver not authorized to view lab results." },
          { status: 403 }
        );
      }
    }

    let results: LabResult[] = Array.isArray(body?.results) ? body.results : [];

    if (results.length === 0) {
      try {
        const snap = await adminDb
          .collection("users")
          .doc(patientUserId)
          .collection("labResults")
          .where("canonicalName", "==", testName)
          .get();

        results = snap.docs.map((doc: { id: string; data: () => Record<string, unknown> }) => ({
          id: doc.id,
          ...(doc.data() as Omit<LabResult, "id">),
        }));
      } catch (dbErr) {
        console.warn("[api/ai/lab-trends] Firestore results lookup skipped:", dbErr);
      }
    }

    const insights = await summarizeLabTrendsAI({
      testName,
      results,
      lang,
    });

    return NextResponse.json(insights);
  } catch (err) {
    console.error("[api/ai/lab-trends] Error:", err);
    return NextResponse.json(
      { error: "Unable to synthesize laboratory trend summary." },
      { status: 500 }
    );
  }
}
