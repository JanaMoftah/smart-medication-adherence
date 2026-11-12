/**
 * Multimodal Medicine Package & Label Recognition Engine
 * Powered by Google Gemini 3.5 Flash (FR-11, Section 7.1)
 * Extracts structured medicine attributes from package photos, blister packs, and prescription labels,
 * evaluates image quality, detects Look-Alike / Sound-Alike (LASA) risks, and matches curated catalog entries.
 */

import { callGeminiApi } from "./gemini-client";
import {
  matchMedicationTextCandidates,
} from "../catalog/medicine-catalog";
import type { MedicationCatalogItem, MedicationForm } from "../../types/index";

export interface ImageQualityAssessment {
  isClear: boolean;
  issues: string[];
  recommendation?: string;
}

export interface MedicationVisionResult {
  matched: boolean;
  sourceOfEntry: "IMAGE_AI" | "OCR" | "BARCODE";
  name: string;
  arabicName?: string;
  activeIngredient: string;
  arabicActiveIngredient?: string;
  catalogId?: string;
  strength: string;
  form: MedicationForm;
  releaseType?: string;
  confidence: number;
  imageQuality: ImageQualityAssessment;
  lookAlikeSoundAlikeWarning?: string;
  extractedText?: string;
  candidates: Array<{
    item: MedicationCatalogItem;
    confidence: number;
    matchedTerms: string[];
  }>;
  ambiguities: string[];
  disclaimer: string;
  engine: "GEMINI_VISION" | "PYTHON_SERVICE" | "NATIVE_FALLBACK";
}

interface RawGeminiMedicationExtraction {
  brandName?: string;
  arabicBrandName?: string;
  activeIngredient?: string;
  arabicActiveIngredient?: string;
  strength?: string;
  form?: string;
  releaseType?: string;
  confidence?: number;
  imageQuality?: {
    isClear?: boolean;
    issues?: string[];
    recommendation?: string;
  };
  lookAlikeSoundAlikeWarning?: string;
  visibleText?: string;
  ambiguities?: string[];
}

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    brandName: { type: "string" },
    arabicBrandName: { type: "string" },
    activeIngredient: { type: "string" },
    arabicActiveIngredient: { type: "string" },
    strength: { type: "string" },
    form: {
      type: "string",
      enum: ["TABLET", "CAPSULE", "LIQUID", "INJECTION", "INHALER", "DROPS", "PATCH", "OTHER"],
    },
    releaseType: { type: "string", enum: ["IMMEDIATE", "EXTENDED", "DELAYED"] },
    confidence: { type: "number" },
    imageQuality: {
      type: "object",
      properties: {
        isClear: { type: "boolean" },
        issues: { type: "array", items: { type: "string" } },
        recommendation: { type: "string" },
      },
    },
    lookAlikeSoundAlikeWarning: { type: "string" },
    visibleText: { type: "string" },
    ambiguities: { type: "array", items: { type: "string" } },
  },
  required: ["brandName", "form"],
};

export async function recognizeMedicationMultimodal(params: {
  buffer?: ArrayBuffer | Uint8Array;
  mimeType?: string;
  ocrText?: string;
  base64Data?: string;
}): Promise<MedicationVisionResult | null> {
  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  let base64 = params.base64Data;
  if (!base64 && params.buffer) {
    base64 = Buffer.from(new Uint8Array(params.buffer)).toString("base64");
  }

  const mime = params.mimeType || "image/jpeg";
  if (base64) {
    parts.push({
      inlineData: {
        mimeType: mime,
        data: base64,
      },
    });
  }

  const promptText = [
    "You are a pharmaceutical packaging and prescription label recognition expert.",
    "Examine this medication image carefully. Extract the following details:",
    "1. Brand Name (e.g. 'Glucophage', 'Cidophage', 'Lipitor', 'Concor', 'Aspocid', 'Panadol', 'Augmentin'). Support English and Arabic packaging.",
    "2. Active Ingredient (INN generic name, e.g. 'Metformin HCl', 'Atorvastatin', 'Bisoprolol').",
    "3. Strength / Dosage (e.g. '500mg', '10mg', '1g').",
    "4. Form (TABLET, CAPSULE, LIQUID, INJECTION, INHALER, DROPS, PATCH, OTHER).",
    "5. Release Type (IMMEDIATE, EXTENDED, DELAYED).",
    "6. Assess image quality (blurriness, glare, poor lighting).",
    "7. Flag any Look-Alike / Sound-Alike (LASA) risk (e.g., confusing Novorapid with Novomix, or Celebrex with Celexa).",
    "8. List all visible text transcribed from the package or label.",
  ];

  if (params.ocrText) {
    promptText.push(`Additional OCR hint text:\n${params.ocrText}`);
  }

  parts.push({ text: promptText.join("\n\n") });

  const result = await callGeminiApi<RawGeminiMedicationExtraction>({
    systemInstruction:
      "You are an AI pharmaceutical specialist powered by Gemini 3.5 Flash. Extract accurate structured medication packaging details. Never guess strength or active ingredient if illegible.",
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 800,
      responseMimeType: "application/json",
      responseSchema: EXTRACTION_SCHEMA,
    },
    timeoutMs: 12000,
  });

  if (!result.success || !result.data) {
    return null;
  }

  const raw = result.data;
  const brandName = (raw.brandName || "").trim();
  const activeIngredient = (raw.activeIngredient || "").trim();
  const strength = (raw.strength || "").trim();
  const form = (raw.form || "TABLET").toUpperCase() as MedicationForm;
  const releaseType = raw.releaseType ? raw.releaseType.toUpperCase().trim() : undefined;
  const confidence = typeof raw.confidence === "number" ? raw.confidence : 0.88;

  const catalogQuery = `${brandName} ${activeIngredient} ${strength}`.trim();
  const candidates = matchMedicationTextCandidates(catalogQuery);
  const topMatch = candidates[0]?.item;

  const ambiguities: string[] = Array.isArray(raw.ambiguities) ? raw.ambiguities : [];
  if (raw.lookAlikeSoundAlikeWarning) {
    ambiguities.push(`Look-Alike / Sound-Alike warning: ${raw.lookAlikeSoundAlikeWarning}`);
  }

  return {
    matched: Boolean(brandName || topMatch),
    sourceOfEntry: "IMAGE_AI",
    name: brandName || topMatch?.brandName || "",
    arabicName: raw.arabicBrandName || topMatch?.arabicBrandName,
    activeIngredient: activeIngredient || topMatch?.activeIngredient || "",
    arabicActiveIngredient: raw.arabicActiveIngredient || topMatch?.arabicActiveIngredient,
    catalogId: topMatch?.catalogId,
    strength: strength || topMatch?.strength || "",
    form: form || topMatch?.form || "TABLET",
    releaseType: releaseType || topMatch?.releaseType,
    confidence,
    imageQuality: {
      isClear: raw.imageQuality?.isClear ?? true,
      issues: raw.imageQuality?.issues || [],
      recommendation: raw.imageQuality?.recommendation,
    },
    lookAlikeSoundAlikeWarning: raw.lookAlikeSoundAlikeWarning || undefined,
    extractedText: raw.visibleText || params.ocrText,
    candidates,
    ambiguities,
    disclaimer:
      "AI-assisted packaging recognition. Patient or caregiver must verify all details against the physical pharmacy prescription label before saving.",
    engine: "GEMINI_VISION",
  };
}

export const recognizeMedicationPackage = recognizeMedicationMultimodal;

export async function recognizeMedicationFromText(
  text: string
): Promise<MedicationVisionResult | null> {
  const result = await callGeminiApi<RawGeminiMedicationExtraction>({
    systemInstruction:
      "You are an AI pharmaceutical specialist powered by Gemini 3.5 Flash. Extract structured medication data from raw OCR text.",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Extract medication details from this text or package transcription: "${text}"`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 600,
      responseMimeType: "application/json",
      responseSchema: EXTRACTION_SCHEMA,
    },
    timeoutMs: 10000,
  });

  if (!result.success || !result.data) {
    return null;
  }

  const raw = result.data;
  const brandName = (raw.brandName || "").trim();
  const activeIngredient = (raw.activeIngredient || "").trim();
  const strength = (raw.strength || "").trim();
  const form = (raw.form || "TABLET").toUpperCase() as MedicationForm;
  const releaseType = raw.releaseType ? raw.releaseType.toUpperCase().trim() : undefined;
  const confidence = typeof raw.confidence === "number" ? raw.confidence : 0.8;

  const catalogQuery = `${brandName} ${activeIngredient} ${strength}`.trim();
  const candidates = matchMedicationTextCandidates(catalogQuery);
  const topMatch = candidates[0]?.item;

  const ambiguities: string[] = Array.isArray(raw.ambiguities) ? raw.ambiguities : [];
  if (raw.lookAlikeSoundAlikeWarning) {
    ambiguities.push(`Look-Alike / Sound-Alike warning: ${raw.lookAlikeSoundAlikeWarning}`);
  }

  return {
    matched: Boolean(brandName || topMatch),
    sourceOfEntry: "OCR",
    name: brandName || topMatch?.brandName || "",
    arabicName: raw.arabicBrandName || topMatch?.arabicBrandName,
    activeIngredient: activeIngredient || topMatch?.activeIngredient || "",
    arabicActiveIngredient: raw.arabicActiveIngredient || topMatch?.arabicActiveIngredient,
    catalogId: topMatch?.catalogId,
    strength: strength || topMatch?.strength || "",
    form: form || topMatch?.form || "TABLET",
    releaseType: releaseType || topMatch?.releaseType,
    confidence,
    imageQuality: { isClear: true, issues: [] },
    lookAlikeSoundAlikeWarning: raw.lookAlikeSoundAlikeWarning || undefined,
    extractedText: text,
    candidates,
    ambiguities,
    disclaimer:
      "AI-assisted text extraction. Patient or caregiver must verify all details against the physical pharmacy prescription label before saving.",
    engine: "GEMINI_VISION",
  };
}
