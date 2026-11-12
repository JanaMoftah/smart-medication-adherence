/**
 * Next.js API Route: AI Clinical Medication Safety Screening (FR-12, FR-15)
 * Powered by Google Gemini 3.5 Flash & Curated National Formulary Rules.
 */

import { NextRequest, NextResponse } from "next/server";
import { auditMedicationSafetyAI } from "@/lib/ai/safety-engine";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
} from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import type { Medication } from "@/types";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`med_safety:${auth.context.uid}`, 30, 60_000);
  if (rateLimited) return rateLimited;

  try {
    const body = await req.json();
    const candidate = body?.candidate;

    if (!candidate || !candidate.name) {
      return NextResponse.json(
        { error: "Candidate medication name is required for safety screening." },
        { status: 400 }
      );
    }

    const lang = body?.lang === "ar" ? "ar" : "en";
    let existingMedications: Medication[] = Array.isArray(body?.existingMedications)
      ? body.existingMedications
      : [];

    if (existingMedications.length === 0) {
      try {
        const snap = await adminDb
          .collection("users")
          .doc(auth.context.uid)
          .collection("medications")
          .where("status", "==", "ACTIVE")
          .get();

        existingMedications = snap.docs.map((doc: { id: string; data: () => Record<string, unknown> }) => ({
          id: doc.id,
          ...(doc.data() as Omit<Medication, "id">),
        }));
      } catch (dbErr) {
        console.warn("[api/ai/medication-safety] Firestore active meds lookup skipped:", dbErr);
      }
    }

    const auditResult = await auditMedicationSafetyAI({
      candidate: {
        id: candidate.id,
        name: candidate.name,
        activeIngredient: candidate.activeIngredient,
        strength: candidate.strength,
        form: candidate.form,
        releaseType: candidate.releaseType,
      },
      existingMedications,
      lang,
    });

    return NextResponse.json(auditResult);
  } catch (err) {
    console.error("[api/ai/medication-safety] Error:", err);
    return NextResponse.json(
      { error: "Unable to complete medication safety screening." },
      { status: 500 }
    );
  }
}
