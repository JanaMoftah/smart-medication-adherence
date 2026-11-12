/**
 * Multimodal Clinical Laboratory Extraction Engine
 * Powered by Google Gemini 3.5 Flash (FR-10, Section 7.2)
 *
 * Extracts structured biomarker observations from PDF documents, high-resolution scans,
 * and smartphone photos of clinical laboratory reports, complete with reference ranges,
 * out-of-range flags, LOINC candidates, and clinical disclaimers.
 */

import { callGeminiApi, GeminiPart } from "./gemini-client";
import { parseLabTextFallback } from "./fallback-extractor";
import type { BiomarkerCandidate } from "../../types/index";

export interface LabExtractionResult {
  success: boolean;
  reportId: string;
  facility?: string;
  collectionDate?: string;
  overallConfidence: number;
  candidates: BiomarkerCandidate[];
  engine: "GEMINI_3_5_FLASH" | "PYTHON_SERVICE" | "NATIVE_FALLBACK";
  disclaimer: string;
  notes?: string[];
}

export function recomputeOutOfRange(
  val: number,
  refLow?: number | null,
  refHigh?: number | null
): boolean {
  if (typeof refLow === "number" && val < refLow) return true;
  if (typeof refHigh === "number" && val > refHigh) return true;
  return false;
}

const LAB_SCHEMA = {
  type: "object",
  properties: {
    facility: { type: "string" },
    collectionDate: { type: "string", description: "YYYY-MM-DD format if detected" },
    overallConfidence: { type: "number" },
    candidates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          canonicalName: { type: "string" },
          originalName: { type: "string" },
          testCode: { type: "string" },
          numericValue: { type: "number" },
          unit: { type: "string" },
          referenceLow: { type: "number" },
          referenceHigh: { type: "number" },
          isOutOfRange: { type: "boolean" },
          confidence: { type: "number" },
          ambiguities: { type: "array", items: { type: "string" } },
        },
        required: ["canonicalName", "numericValue", "unit"],
      },
    },
    notes: { type: "array", items: { type: "string" } },
  },
  required: ["candidates"],
};

export async function extractLabReportWithGemini(params: {
  reportId: string;
  buffer?: ArrayBuffer | Uint8Array;
  mimeType?: string;
  rawText?: string;
  base64Data?: string;
}): Promise<LabExtractionResult | null> {
  const parts: GeminiPart[] = [];

  let mime = params.mimeType || "application/pdf";
  let base64 = params.base64Data;

  if (!base64 && params.buffer) {
    base64 = Buffer.from(new Uint8Array(params.buffer)).toString("base64");
  }

  if (base64) {
    parts.push({
      inlineData: {
        mimeType: mime,
        data: base64,
      },
    });
  }

  const promptText = [
    "You are an expert laboratory document extraction AI for a clinical adherence platform.",
    "Carefully extract all laboratory test measurements from this document.",
    "Normalize canonical biomarker names (e.g., 'Hemoglobin A1c', 'Fasting Glucose', 'Serum Creatinine', 'eGFR', 'Total Cholesterol', 'HDL Cholesterol', 'LDL Cholesterol', 'Triglycerides', 'TSH', 'ALT', 'AST', 'Total Hemoglobin', 'WBC', 'Platelets').",
    "Identify reference ranges (referenceLow, referenceHigh), numeric values, units, and collection date (YYYY-MM-DD).",
    "Support both English and Arabic reports (e.g. 'تحليل السكر التراكمي', 'وظائف كبد', 'وظائف كلى').",
    "CRITICAL: Do NOT infer or hallucinate clinical values not visible in the document.",
  ];

  if (params.rawText) {
    promptText.push(`Extracted text layer:\n${params.rawText}`);
  }

  parts.push({ text: promptText.join("\n\n") });

  const result = await callGeminiApi<{
    facility?: string;
    collectionDate?: string;
    overallConfidence?: number;
    candidates?: Array<{
      canonicalName: string;
      originalName?: string;
      testCode?: string;
      numericValue: number;
      unit: string;
      referenceLow?: number | null;
      referenceHigh?: number | null;
      isOutOfRange?: boolean;
      confidence?: number;
      ambiguities?: string[];
    }>;
    notes?: string[];
  }>({
    systemInstruction:
      "You are an AI clinical lab extractor running on Gemini 3.5 Flash. Extract structured laboratory observations with extreme precision. Never guess values.",
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 1500,
      responseMimeType: "application/json",
      responseSchema: LAB_SCHEMA,
    },
    timeoutMs: 15000,
  });

  if (!result.success || !result.data || !Array.isArray(result.data.candidates)) {
    return null;
  }

  const raw = result.data;
  let candidateIndex = 1;

  const candidateList = raw.candidates ?? [];
  const candidates: BiomarkerCandidate[] = candidateList.map((c) => {
    const num = Number(c.numericValue);
    const low = typeof c.referenceLow === "number" ? c.referenceLow : null;
    const high = typeof c.referenceHigh === "number" ? c.referenceHigh : null;
    const outOfRange = recomputeOutOfRange(num, low, high);

    return {
      candidateId: `cand_${params.reportId}_${candidateIndex++}`,
      rawText: (c.originalName || c.canonicalName || "").trim(),
      canonicalName: (c.canonicalName || "Unknown Test").trim(),
      testCode: c.testCode || undefined,
      numericValue: num,
      unit: (c.unit || "").trim(),
      referenceLow: low,
      referenceHigh: high,
      isOutOfRange: outOfRange,
      confidence: typeof c.confidence === "number" ? c.confidence : 0.9,
      ambiguities: Array.isArray(c.ambiguities) ? c.ambiguities : [],
    };
  });

  return {
    success: true,
    reportId: params.reportId,
    facility: raw.facility?.trim(),
    collectionDate: raw.collectionDate?.trim(),
    overallConfidence:
      typeof raw.overallConfidence === "number" ? raw.overallConfidence : 0.92,
    candidates,
    engine: "GEMINI_3_5_FLASH",
    disclaimer:
      "AI-extracted laboratory measurements for patient information only. Not a medical diagnosis. All values must be verified against official laboratory records by a licensed healthcare provider.",
    notes: raw.notes,
  };
}

export async function extractLabReportUniversal(params: {
  reportId: string;
  buffer?: ArrayBuffer | Uint8Array;
  mimeType?: string;
  rawText?: string;
  base64Data?: string;
}): Promise<LabExtractionResult> {
  try {
    const geminiRes = await extractLabReportWithGemini(params);
    if (geminiRes && geminiRes.candidates.length > 0) {
      return geminiRes;
    }
  } catch (err) {
    console.warn("[lab-extractor] Gemini 3.5 Flash extraction error, falling back:", err);
  }

  const fallback = parseLabTextFallback(params.rawText || "", params.reportId);
  return {
    success: fallback.success,
    reportId: fallback.reportId,
    facility: fallback.detectedFacility,
    collectionDate: fallback.collectionDate,
    overallConfidence: fallback.overallConfidence,
    candidates: fallback.candidates,
    engine: "NATIVE_FALLBACK",
    disclaimer:
      "Deterministic pattern-matched extraction. Please review all fields with original laboratory records.",
  };
}
