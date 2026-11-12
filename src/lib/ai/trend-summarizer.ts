/**
 * AI Laboratory Longitudinal Trend Summarizer
 * Powered by Google Gemini 3.5 Flash (FR-08, FR-09, FR-10, FR-15)
 *
 * Generates cautious, plain-language longitudinal trend insights and physician discussion questions.
 * Strictly enforces non-causal safety boundaries: never claims a medication adherence pattern
 * caused or altered a laboratory outcome.
 */

import { callGeminiApi } from "./gemini-client";
import { analyzeBiomarkerTrend } from "../laboratory/analytics";
import type { LabResult } from "../../types/index";

export interface LabTrendSummaryInput {
  testName: string;
  results: LabResult[];
  lang?: "en" | "ar";
}

export interface LabTrendInsight {
  testName: string;
  primaryUnit: string;
  direction: "INCREASING" | "DECREASING" | "STABLE" | "INSUFFICIENT_DATA" | "INCOMPATIBLE_UNITS";
  deltaAbsolute: number | null;
  deltaPercent: number | null;
  pointCount: number;
  plainLanguageSummary: string;
  clinicalContextNotes: string[];
  suggestedDoctorQuestions: string[];
  engine: "GEMINI_3_5_FLASH" | "DETERMINISTIC_RULES";
  disclaimer: string;
}

const TREND_INSIGHT_SCHEMA = {
  type: "object",
  properties: {
    plainLanguageSummary: { type: "string" },
    clinicalContextNotes: { type: "array", items: { type: "string" } },
    suggestedDoctorQuestions: { type: "array", items: { type: "string" } },
  },
  required: ["plainLanguageSummary", "clinicalContextNotes", "suggestedDoctorQuestions"],
};

export async function summarizeLabTrendsAI(
  input: LabTrendSummaryInput
): Promise<LabTrendInsight> {
  const lang = input.lang === "ar" ? "ar" : "en";
  const trend = analyzeBiomarkerTrend(input.results, input.testName);

  const baseDisclaimer =
    lang === "ar"
      ? "تنبيه هام: هذا التحليل هو وصف حسابي لتغير المؤشرات ولا يقدم تشخيصاً طبياً ولا يثبت سببية بين الأدوية والنتائج. يرجى استشارة الطبيب المعالج."
      : "Important: This summary describes numerical trends over time. It does not provide medical diagnosis or claim medication adherence caused these laboratory values. Always consult your physician.";

  if (trend.direction === "INSUFFICIENT_DATA" || trend.direction === "INCOMPATIBLE_UNITS") {
    const summary =
      trend.direction === "INSUFFICIENT_DATA"
        ? lang === "ar"
          ? `لا تتوفر نتائج كافية لتحليل مسار ${input.testName}. يتطلب التحليل نتيجتين على الأقل من تقارير مؤكدة.`
          : `At least two verified test results are required to establish a meaningful trend for ${input.testName}.`
        : lang === "ar"
        ? `تم رصد وحدات قياس غير متوافقة لـ ${input.testName}. تم إيقاف حساب الاتجاه لتجنب المقارنات المضللة.`
        : `Mixed incompatible units detected for ${input.testName}. Trend calculation suspended to avoid misleading comparisons.`;

    return {
      testName: input.testName,
      primaryUnit: trend.primaryUnit,
      direction: trend.direction,
      deltaAbsolute: trend.deltaAbsolute,
      deltaPercent: trend.deltaPercent,
      pointCount: trend.points.length,
      plainLanguageSummary: summary,
      clinicalContextNotes: trend.warningMessage ? [trend.warningMessage] : [],
      suggestedDoctorQuestions:
        lang === "ar"
          ? [
              `ما هو المعدل المستهدف الخاص بي لتحليل ${input.testName}؟`,
              `متى يفضل إعادة هذا التحليل في المتابعة القادمة؟`,
            ]
          : [
              `What is my personalized target range for ${input.testName}?`,
              `When should I repeat this test for my next follow-up?`,
            ],
      engine: "DETERMINISTIC_RULES",
      disclaimer: baseDisclaimer,
    };
  }

  const directionTextEn =
    trend.direction === "INCREASING"
      ? "increased"
      : trend.direction === "DECREASING"
      ? "decreased"
      : "remained stable";

  const directionTextAr =
    trend.direction === "INCREASING"
      ? "ارتفع"
      : trend.direction === "DECREASING"
      ? "انخفض"
      : "بقي مستقراً";

  const deltaStr =
    trend.deltaPercent !== null
      ? `${trend.deltaPercent > 0 ? "+" : ""}${trend.deltaPercent}%`
      : "";

  let defaultSummary =
    lang === "ar"
      ? `${input.testName} ${directionTextAr} عبر ${trend.points.length} قراءات مسجلة (${deltaStr}). آخر قيمة هي ${trend.latestPoint?.numericValue} ${trend.primaryUnit}.`
      : `${input.testName} ${directionTextEn} across ${trend.points.length} recorded measurements (${deltaStr}). The latest value is ${trend.latestPoint?.numericValue} ${trend.primaryUnit}.`;

  const defaultQuestions =
    lang === "ar"
      ? [
          `ما هو المعدل المستهدف المفضل لي لتحليل ${input.testName} بناءً على خطتي العلاجية؟`,
          `هل يلزم أي تعديل في نمط الحياة أو مواعيد الأدوية لمتابعة هذا المسار؟`,
        ]
      : [
          `What is my personalized target range for ${input.testName}?`,
          `Should we continue my current regimen and when should we schedule the next check?`,
        ];

  try {
    const historicalPoints = trend.points.map((p) => ({
      date: p.collectionDate || "Unknown Date",
      value: p.normalizedValue,
      unit: p.normalizedUnit,
      referenceLow: p.normalizedRefLow,
      referenceHigh: p.normalizedRefHigh,
      isOutOfRange: p.isOutOfRange,
    }));

    const prompt = [
      `You are an empathetic, clinically rigorous patient education assistant.`,
      `Explain the numerical trend for the laboratory test "${input.testName}" in plain, accessible language.`,
      `Language: ${lang === "ar" ? "Arabic" : "English"}.`,
      `Longitudinal Trend Data:`,
      JSON.stringify(
        {
          testName: input.testName,
          direction: trend.direction,
          deltaAbsolute: trend.deltaAbsolute,
          deltaPercent: trend.deltaPercent,
          primaryUnit: trend.primaryUnit,
          outOfRangeCount: trend.outOfRangeCount,
          points: historicalPoints,
        },
        null,
        2
      ),
      `CRITICAL CLINICAL SAFETY RULES:`,
      `1. NON-CAUSALITY: NEVER state or imply that taking or missing medications caused these test results. Use cautious phrasing (e.g. "Values shifted over this period", not "Medication caused this drop").`,
      `2. NON-DIAGNOSTIC: Never give a formal diagnosis or suggest dosage changes.`,
      `3. Formulate 2-3 specific, collaborative questions the patient can ask their physician during their next visit.`,
      `4. Provide 1-2 objective context notes explaining what this test measures generally.`,
    ].join("\n\n");

    const geminiRes = await callGeminiApi<{
      plainLanguageSummary?: string;
      clinicalContextNotes?: string[];
      suggestedDoctorQuestions?: string[];
    }>({
      systemInstruction:
        "You are an AI clinical laboratory educator running on Gemini 3.5 Flash. Formulate cautious, empowering, non-causal patient insights.",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 600,
        responseMimeType: "application/json",
        responseSchema: TREND_INSIGHT_SCHEMA,
      },
      timeoutMs: 10000,
    });

    if (geminiRes.success && geminiRes.data?.plainLanguageSummary) {
      return {
        testName: input.testName,
        primaryUnit: trend.primaryUnit,
        direction: trend.direction,
        deltaAbsolute: trend.deltaAbsolute,
        deltaPercent: trend.deltaPercent,
        pointCount: trend.points.length,
        plainLanguageSummary: geminiRes.data.plainLanguageSummary.trim(),
        clinicalContextNotes:
          Array.isArray(geminiRes.data.clinicalContextNotes) &&
          geminiRes.data.clinicalContextNotes.length > 0
            ? geminiRes.data.clinicalContextNotes
            : [
                lang === "ar"
                  ? `تم رصد ${trend.outOfRangeCount} قراءة خارج النطاق المرجعي.`
                  : `${trend.outOfRangeCount} measurement(s) were flagged outside standard reference ranges.`,
              ],
        suggestedDoctorQuestions:
          Array.isArray(geminiRes.data.suggestedDoctorQuestions) &&
          geminiRes.data.suggestedDoctorQuestions.length > 0
            ? geminiRes.data.suggestedDoctorQuestions
            : defaultQuestions,
        engine: "GEMINI_3_5_FLASH",
        disclaimer: baseDisclaimer,
      };
    }
  } catch (err) {
    console.warn("[trend-summarizer] Gemini AI call failed, falling back to deterministic:", err);
  }

  return {
    testName: input.testName,
    primaryUnit: trend.primaryUnit,
    direction: trend.direction,
    deltaAbsolute: trend.deltaAbsolute,
    deltaPercent: trend.deltaPercent,
    pointCount: trend.points.length,
    plainLanguageSummary: defaultSummary,
    clinicalContextNotes: [
      lang === "ar"
        ? `إجمالي القراءات المسجلة: ${trend.points.length} قراءة. القراءات الخارجة عن النطاق: ${trend.outOfRangeCount}.`
        : `Total verified measurements: ${trend.points.length}. Out-of-range observations: ${trend.outOfRangeCount}.`,
    ],
    suggestedDoctorQuestions: defaultQuestions,
    engine: "DETERMINISTIC_RULES",
    disclaimer: baseDisclaimer,
  };
}
