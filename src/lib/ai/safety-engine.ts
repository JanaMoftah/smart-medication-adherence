/**
 * AI-Assisted Clinical Medication Safety Engine
 * Powered by Google Gemini 3.5 Flash & Curated Formulary Rules (FR-12, FR-15)
 *
 * Evaluates duplicate active ingredients, class duplications, drug-drug interactions,
 * food/timing precautions, and Look-Alike / Sound-Alike (LASA) risks with bilingual support.
 */

import { callGeminiApi } from "./gemini-client";
import {
  evaluateMedicationSafety as evaluateCuratedSafety,
  inferActiveIngredientFromName,
} from "../catalog/medicine-catalog";
import type { Medication, SafetyWarning } from "../../types/index";

export interface MedicationSafetyAuditInput {
  candidate: {
    id?: string;
    name: string;
    activeIngredient?: string;
    strength?: string;
    form?: string;
    releaseType?: string;
  };
  existingMedications: Medication[];
  lang?: "en" | "ar";
}

export interface MedicationSafetyAuditResult {
  warnings: SafetyWarning[];
  highSeverityCount: number;
  moderateSeverityCount: number;
  engine: "GEMINI_3_5_FLASH" | "CURATED_RULES";
  disclaimer: string;
}

const SAFETY_EVALUATION_SCHEMA = {
  type: "object",
  properties: {
    warnings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["DUPLICATE_INGREDIENT", "DRUG_INTERACTION"],
          },
          severity: {
            type: "string",
            enum: ["HIGH", "MODERATE", "LOW"],
          },
          title: { type: "string" },
          description: { type: "string" },
          conflictingMedicationNames: {
            type: "array",
            items: { type: "string" },
          },
          mechanism: { type: "string" },
          recommendation: { type: "string" },
        },
        required: [
          "type",
          "severity",
          "title",
          "description",
          "conflictingMedicationNames",
          "recommendation",
        ],
      },
    },
  },
  required: ["warnings"],
};

export async function auditMedicationSafetyAI(
  input: MedicationSafetyAuditInput
): Promise<MedicationSafetyAuditResult> {
  const lang = input.lang === "ar" ? "ar" : "en";
  const activeExisting = input.existingMedications.filter(
    (m) => m.status === "ACTIVE" && (!input.candidate.id || m.id !== input.candidate.id)
  );

  const curatedWarnings = evaluateCuratedSafety(
    input.candidate,
    activeExisting,
    lang
  );

  if (activeExisting.length === 0) {
    return {
      warnings: curatedWarnings,
      highSeverityCount: curatedWarnings.filter((w) => w.severity === "HIGH").length,
      moderateSeverityCount: curatedWarnings.filter((w) => w.severity === "MODERATE").length,
      engine: "CURATED_RULES",
      disclaimer:
        lang === "ar"
          ? "تنبيه استرشادي: هذه الفحوصات للمساعدة فقط وليست بديلاً عن الاستشارة الطبية المباشرة من الطبيب أو الصيدلي."
          : "Informational clinical safety screening only. Not a medical diagnosis or prescription. Always consult a licensed physician or pharmacist.",
    };
  }

  try {
    const candidateIngredient = inferActiveIngredientFromName(
      input.candidate.name,
      input.candidate.activeIngredient
    );

    const activeMedsSummary = activeExisting.map((m) => ({
      id: m.id,
      name: m.name,
      activeIngredient: m.activeIngredient || inferActiveIngredientFromName(m.name),
      strength: m.strength,
      form: m.form,
      instructions: m.instructions,
    }));

    const candidateSummary = {
      name: input.candidate.name,
      activeIngredient: candidateIngredient,
      strength: input.candidate.strength || "Unspecified",
      form: input.candidate.form || "TABLET",
      releaseType: input.candidate.releaseType || "IMMEDIATE",
    };

    const prompt = [
      `Perform a comprehensive pharmacological safety review for a patient considering adding a new medication to their current regimen.`,
      `Language: ${lang === "ar" ? "Arabic" : "English"}.`,
      `New Medication Candidate: ${JSON.stringify(candidateSummary)}`,
      `Current Active Medications: ${JSON.stringify(activeMedsSummary)}`,
      `Focus on:`,
      `1. Exact or therapeutic class duplicate ingredients (e.g. dual NSAIDs, dual ACE inhibitors/ARBs, dual biguanides).`,
      `2. Clinically significant drug-drug interactions (CYP450 inhibition/induction, QT prolongation, additive hypotensive or bleeding risks).`,
      `3. Important timing or food precautions (e.g. taking with food, separating by 2 hours from antacids or iron).`,
      `Strict Rules: Do not make medical diagnoses. Provide concrete, non-alarmist recommendations for discussion with the physician or pharmacist. Map severity accurately: HIGH (dangerous / potentially fatal / major bleeding), MODERATE (efficacy reduction / monitor closely), LOW (minor / food precaution).`,
    ].join("\n\n");

    const geminiRes = await callGeminiApi<{
      warnings?: Array<{
        type: "DUPLICATE_INGREDIENT" | "DRUG_INTERACTION";
        severity: "HIGH" | "MODERATE" | "LOW";
        title: string;
        description: string;
        conflictingMedicationNames: string[];
        mechanism?: string;
        recommendation: string;
      }>;
    }>({
      systemInstruction:
        "You are an expert clinical pharmacology safety screening system powered by Gemini 3.5 Flash. Return structured JSON safety alerts.",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1200,
        responseMimeType: "application/json",
        responseSchema: SAFETY_EVALUATION_SCHEMA,
      },
      timeoutMs: 10000,
    });

    if (geminiRes.success && geminiRes.data?.warnings) {
      const mergedWarnings: SafetyWarning[] = [...curatedWarnings];
      const seenPairs = new Set<string>();

      for (const cw of curatedWarnings) {
        for (const cName of cw.conflictingMedicationNames) {
          seenPairs.add(`${cw.type}_${cName.toLowerCase()}`);
        }
      }

      for (const gw of geminiRes.data.warnings) {
        const conflictingIds = activeExisting
          .filter((m) =>
            gw.conflictingMedicationNames.some(
              (cn) =>
                m.name.toLowerCase().includes(cn.toLowerCase()) ||
                cn.toLowerCase().includes(m.name.toLowerCase())
            )
          )
          .map((m) => m.id);

        const key = `${gw.type}_${gw.conflictingMedicationNames.join(",").toLowerCase()}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          mergedWarnings.push({
            id: `ai_warn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            type: gw.type,
            severity: gw.severity,
            title: gw.title,
            description: gw.description,
            conflictingMedicationIds: conflictingIds,
            conflictingMedicationNames: gw.conflictingMedicationNames,
            source: "Gemini 3.5 Flash Clinical Safety Engine",
            recommendation: gw.recommendation,
          });
        }
      }

      return {
        warnings: mergedWarnings,
        highSeverityCount: mergedWarnings.filter((w) => w.severity === "HIGH").length,
        moderateSeverityCount: mergedWarnings.filter((w) => w.severity === "MODERATE").length,
        engine: "GEMINI_3_5_FLASH",
        disclaimer:
          lang === "ar"
            ? "تنبيه استرشادي: هذه الفحوصات للمساعدة فقط وليست بديلاً عن الاستشارة الطبية المباشرة من الطبيب أو الصيدلي."
            : "Informational clinical safety screening only. Not a medical diagnosis or prescription. Always consult a licensed physician or pharmacist.",
      };
    }
  } catch (err) {
    console.warn("[safety-engine] Gemini AI safety call failed, returning curated warnings:", err);
  }

  return {
    warnings: curatedWarnings,
    highSeverityCount: curatedWarnings.filter((w) => w.severity === "HIGH").length,
    moderateSeverityCount: curatedWarnings.filter((w) => w.severity === "MODERATE").length,
    engine: "CURATED_RULES",
    disclaimer:
      lang === "ar"
        ? "تنبيه استرشادي: هذه الفحوصات للمساعدة فقط وليست بديلاً عن الاستشارة الطبية المباشرة من الطبيب أو الصيدلي."
        : "Informational clinical safety screening only. Not a medical diagnosis or prescription. Always consult a licensed physician or pharmacist.",
  };
}
