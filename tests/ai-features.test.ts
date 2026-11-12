/**
 * Automated Verification Suite for AI Features
 * Verifies Gemini 3.5 Flash Integration, Fallbacks, Safety Boundaries & Medical Disclaimers
 * Aligned with Graduation Project Report (Sections 4, 7, 10, 11, 16)
 */

import { DEFAULT_GEMINI_MODEL } from "../src/lib/ai/gemini-client";
import { recomputeOutOfRange } from "../src/lib/ai/lab-extractor";
import {
  categorizeTimeOfDay,
  computeDoseLatencyMinutes,
  calculateAdherencePatterns,
} from "../src/lib/ai/adherence-analytics";
import { evaluateMedicationSafety } from "../src/lib/catalog/medicine-catalog";
import { summarizeLabTrendsAI } from "../src/lib/ai/trend-summarizer";
import type { DoseLog, LabResult, Medication } from "../src/types/index";

describe("AI Features & Clinical Safety Safeguards", () => {
  describe("1. Model Configuration & Default Parameters", () => {
    it("defaults to gemini-3.5-flash as mandated for advanced reasoning", () => {
      expect(DEFAULT_GEMINI_MODEL).toBe("gemini-3.5-flash");
    });
  });

  describe("2. Multimodal Laboratory Extraction & Out-of-Range Recomputation", () => {
    it("correctly identifies within-range biomarker values", () => {
      const isOut = recomputeOutOfRange(5.2, 4.0, 5.6); // HbA1c normal
      expect(isOut).toBe(false);
    });

    it("correctly flags high out-of-range values", () => {
      const isOut = recomputeOutOfRange(8.5, 4.0, 5.6); // HbA1c elevated
      expect(isOut).toBe(true);
    });

    it("correctly flags low out-of-range values", () => {
      const isOut = recomputeOutOfRange(3.2, 4.0, 5.6); // HbA1c low
      expect(isOut).toBe(true);
    });

    it("handles one-sided thresholds (e.g. eGFR > 60, LDL < 100)", () => {
      const egfrGood = recomputeOutOfRange(85, 60, null);
      expect(egfrGood).toBe(false);

      const egfrLow = recomputeOutOfRange(45, 60, null);
      expect(egfrLow).toBe(true);

      const ldlHigh = recomputeOutOfRange(140, null, 100);
      expect(ldlHigh).toBe(true);
    });
  });

  describe("3. Adherence Pattern Analytics & Confirmation Latency", () => {
    it("categorizes time of day correctly into four clinical slots", () => {
      expect(categorizeTimeOfDay("08:00")).toBe("MORNING");
      expect(categorizeTimeOfDay("13:30")).toBe("AFTERNOON");
      expect(categorizeTimeOfDay("19:00")).toBe("EVENING");
      expect(categorizeTimeOfDay("23:15")).toBe("NIGHT");
      expect(categorizeTimeOfDay("03:00")).toBe("NIGHT");
    });

    it("computes dose latency in minutes between scheduled time and actual timestamp", () => {
      // 08:00 scheduled, taken at 08:20 (20 min delay -> on time)
      const delay20 = computeDoseLatencyMinutes("08:00", "2026-11-12T08:20:00.000Z");
      expect(delay20).toBe(20);

      // 08:00 scheduled, taken at 09:15 (75 min delay -> delayed)
      const delay75 = computeDoseLatencyMinutes("08:00", "2026-11-12T09:15:00.000Z");
      expect(delay75).toBe(75);
    });

    it("calculates multi-dimensional adherence statistics and weekend drop-offs", () => {
      const logs: DoseLog[] = [
        // Weekdays (Mon-Thu, Nov 9-12, 2026)
        {
          id: "log1",
          userId: "u1",
          medicationId: "m1",
          scheduleId: "s1",
          medicationName: "Metformin",
          scheduledTime: "08:00",
          scheduledDate: "2026-11-09", // Monday
          status: "TAKEN",
          loggedAt: "2026-11-09T08:10:00.000Z",
          actualTakenAt: "2026-11-09T08:10:00.000Z",
        },
        {
          id: "log2",
          userId: "u1",
          medicationId: "m1",
          scheduleId: "s1",
          medicationName: "Metformin",
          scheduledTime: "08:00",
          scheduledDate: "2026-11-10", // Tuesday
          status: "TAKEN",
          loggedAt: "2026-11-10T08:15:00.000Z",
          actualTakenAt: "2026-11-10T08:15:00.000Z",
        },
        {
          id: "log3",
          userId: "u1",
          medicationId: "m1",
          scheduleId: "s1",
          medicationName: "Metformin",
          scheduledTime: "20:00",
          scheduledDate: "2026-11-11", // Wednesday
          status: "TAKEN",
          loggedAt: "2026-11-11T20:05:00.000Z",
          actualTakenAt: "2026-11-11T20:05:00.000Z",
        },
        // Weekend (Fri-Sat, Nov 13-14, 2026) with skips
        {
          id: "log4",
          userId: "u1",
          medicationId: "m1",
          scheduleId: "s1",
          medicationName: "Metformin",
          scheduledTime: "08:00",
          scheduledDate: "2026-11-13", // Friday (weekend in Egypt)
          status: "SKIPPED",
          skipReason: "FORGOT",
          loggedAt: "2026-11-13T10:00:00.000Z",
        },
        {
          id: "log5",
          userId: "u1",
          medicationId: "m1",
          scheduleId: "s1",
          medicationName: "Metformin",
          scheduledTime: "08:00",
          scheduledDate: "2026-11-14", // Saturday (weekend)
          status: "SKIPPED",
          skipReason: "FORGOT",
          loggedAt: "2026-11-14T10:00:00.000Z",
        },
      ];

      const patterns = calculateAdherencePatterns(logs);
      expect(patterns.totalDoses).toBe(5);
      expect(patterns.overallAdherencePercentage).toBe(60);
      expect(patterns.weekdayWeekendStats.weekdayAdherencePercentage).toBe(100);
      expect(patterns.weekdayWeekendStats.weekendAdherencePercentage).toBe(0);
      expect(patterns.weekdayWeekendStats.weekendDropOff).toBe(true);
      expect(patterns.latencySummary.onTimeCount).toBeGreaterThan(0);
      expect(patterns.skipReasons.length).toBe(1);
      expect(patterns.skipReasons[0].reason).toBe("FORGOT");
    });
  });

  describe("4. Medication Safety & Duplicate Ingredient Detection", () => {
    it("detects duplicate active ingredients across different brand names", () => {
      const existing: Medication[] = [
        {
          id: "med1",
          userId: "u1",
          name: "Glucophage XR",
          activeIngredient: "Metformin",
          strength: "500mg",
          form: "TABLET",
          colorTag: "#0f766e",
          status: "ACTIVE",
          startDate: "2026-01-01",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ];

      // Attempt to add Cidophage (also Metformin)
      const warnings = evaluateMedicationSafety(
        {
          name: "Cidophage",
          activeIngredient: "Metformin",
          strength: "1000mg",
        },
        existing,
        "en"
      );

      expect(warnings.length).toBeGreaterThan(0);
      const dup = warnings.find((w) => w.type === "DUPLICATE_INGREDIENT");
      expect(dup).toBeDefined();
      expect(dup?.severity).toBe("HIGH");
      expect(dup?.conflictingMedicationNames).toContain("Glucophage XR");
    });

    it("detects dangerous drug interactions between Warfarin and Aspirin", () => {
      const existing: Medication[] = [
        {
          id: "med_warfarin",
          userId: "u1",
          name: "Coumadin",
          activeIngredient: "Warfarin",
          strength: "5mg",
          form: "TABLET",
          colorTag: "#be123c",
          status: "ACTIVE",
          startDate: "2026-01-01",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ];

      const warnings = evaluateMedicationSafety(
        {
          name: "Aspocid",
          activeIngredient: "Aspirin",
          strength: "75mg",
        },
        existing,
        "en"
      );

      const interaction = warnings.find((w) => w.type === "DRUG_INTERACTION");
      expect(interaction).toBeDefined();
      expect(interaction?.severity).toBe("HIGH");
      expect(interaction?.description.toLowerCase()).toContain("bleeding");
    });
  });

  describe("5. Longitudinal Trend Analysis & Non-Causality Safeguards", () => {
    it("generates cautious trend summaries with explicit non-causal medical disclaimer", async () => {
      const results: LabResult[] = [
        {
          id: "r1",
          userId: "u1",
          reportId: "rep1",
          testName: "Hemoglobin A1c",
          numericValue: 7.8,
          unit: "%",
          referenceLow: 4.0,
          referenceHigh: 5.6,
          isOutOfRange: true,
          collectionDate: "2026-03-01",
          verifiedAt: "2026-03-01T00:00:00.000Z",
        },
        {
          id: "r2",
          userId: "u1",
          reportId: "rep2",
          testName: "Hemoglobin A1c",
          numericValue: 6.9,
          unit: "%",
          referenceLow: 4.0,
          referenceHigh: 5.6,
          isOutOfRange: true,
          collectionDate: "2026-06-01",
          verifiedAt: "2026-06-01T00:00:00.000Z",
        },
      ];

      const insight = await summarizeLabTrendsAI({
        testName: "Hemoglobin A1c",
        results,
        lang: "en",
      });

      expect(insight.direction).toBe("DECREASING");
      expect(insight.deltaAbsolute).toBe(-0.9);
      expect(insight.disclaimer).toBeDefined();
      expect(insight.disclaimer.toLowerCase()).toContain("not provide medical diagnosis");
      expect(insight.suggestedDoctorQuestions.length).toBeGreaterThan(0);
    });

    it("supports Arabic language output with Arabic medical disclaimer", async () => {
      const results: LabResult[] = [
        {
          id: "r1",
          userId: "u1",
          reportId: "rep1",
          testName: "Fasting Glucose",
          numericValue: 140,
          unit: "mg/dL",
          referenceLow: 70,
          referenceHigh: 99,
          isOutOfRange: true,
          collectionDate: "2026-01-01",
          verifiedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "r2",
          userId: "u1",
          reportId: "rep2",
          testName: "Fasting Glucose",
          numericValue: 110,
          unit: "mg/dL",
          referenceLow: 70,
          referenceHigh: 99,
          isOutOfRange: true,
          collectionDate: "2026-04-01",
          verifiedAt: "2026-04-01T00:00:00.000Z",
        },
      ];

      const insight = await summarizeLabTrendsAI({
        testName: "Fasting Glucose",
        results,
        lang: "ar",
      });

      expect(insight.direction).toBe("DECREASING");
      expect(insight.disclaimer).toContain("تنبيه هام");
      expect(insight.suggestedDoctorQuestions.length).toBeGreaterThan(0);
    });
  });
});
