/**
 * Standalone Automated Test Runner
 * Smart Medication Adherence Platform
 */

import assert from "node:assert/strict";

console.log("====================================================");
console.log("SMART MEDICATION ADHERENCE PLATFORM — TEST SUITE");
console.log("====================================================\n");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

// -----------------------------------------------------------------------------
// Suite 1: Schedule & Timezone Logic
// -----------------------------------------------------------------------------
console.log("Suite 1: Timezone, Schedule & Adherence Calculations");

import {
  isScheduleDueOnDate,
  generateDailySlots,
  calculateAdherenceMetrics,
} from "../src/lib/dates/timezone.ts";

const sampleMed = {
  id: "med_1",
  userId: "user_1",
  name: "Metformin",
  form: "TABLET",
  strength: "500mg",
  colorTag: "#0f766e",
  status: "ACTIVE",
  startDate: "2026-01-01",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

test("Daily schedule is due on dates within active window", () => {
  const dailySchedule = {
    id: "sched_1",
    userId: "user_1",
    medicationId: "med_1",
    frequencyType: "DAILY",
    doseTimes: ["08:00", "20:00"],
    dosageQuantity: "1 tablet",
    timeZone: "UTC",
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  assert.equal(isScheduleDueOnDate(dailySchedule, sampleMed, "2026-05-15"), true);
  assert.equal(isScheduleDueOnDate(dailySchedule, sampleMed, "2025-12-31"), false);
});

test("Interval schedule correctly calculates every 3 days cadence", () => {
  const intervalSchedule = {
    id: "sched_2",
    userId: "user_1",
    medicationId: "med_1",
    frequencyType: "INTERVAL_DAYS",
    intervalDays: 3,
    doseTimes: ["09:00"],
    dosageQuantity: "1 tablet",
    timeZone: "UTC",
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  assert.equal(isScheduleDueOnDate(intervalSchedule, sampleMed, "2026-01-01"), true);
  assert.equal(isScheduleDueOnDate(intervalSchedule, sampleMed, "2026-01-02"), false);
  assert.equal(isScheduleDueOnDate(intervalSchedule, sampleMed, "2026-01-04"), true);
});

test("generateDailySlots produces sorted chronological slots", () => {
  const schedule = {
    id: "sched_1",
    userId: "user_1",
    medicationId: "med_1",
    frequencyType: "DAILY",
    doseTimes: ["20:00", "08:00"],
    dosageQuantity: "1 tablet",
    timeZone: "UTC",
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  const doseLogs = [
    {
      id: "log_1",
      userId: "user_1",
      medicationId: "med_1",
      scheduleId: "sched_1",
      medicationName: "Metformin",
      scheduledTime: "08:00",
      scheduledDate: "2026-05-15",
      status: "TAKEN",
      loggedAt: "2026-05-15T08:05:00Z",
    },
  ];

  const slots = generateDailySlots([sampleMed], [schedule], "2026-05-15", doseLogs);
  assert.equal(slots.length, 2);
  assert.equal(slots[0].scheduledTime, "08:00");
  assert.equal(slots[0].status, "TAKEN");
  assert.equal(slots[1].scheduledTime, "20:00");
  assert.equal(slots[1].status, undefined);
});

test("calculateAdherenceMetrics handles zero division and percentage math", () => {
  const zeroMetrics = calculateAdherenceMetrics(0, 0, 0);
  assert.equal(zeroMetrics.adherencePercentage, 100);

  const regularMetrics = calculateAdherenceMetrics(4, 3, 1);
  assert.equal(regularMetrics.adherencePercentage, 100);
  assert.equal(regularMetrics.pendingCount, 0);

  const halfMetrics = calculateAdherenceMetrics(4, 2, 0);
  assert.equal(halfMetrics.adherencePercentage, 50);
  assert.equal(halfMetrics.pendingCount, 2);
});

// -----------------------------------------------------------------------------
// Suite 2: Fallback Laboratory Extraction Engine
// -----------------------------------------------------------------------------
console.log("\nSuite 2: Fallback Laboratory OCR & Biomarker Extraction");

import { parseLabTextFallback } from "../src/lib/ai/fallback-extractor.ts";

const SYNTHETIC_QUEST_PANEL = `
QUEST DIAGNOSTICS - CLINICAL PATHOLOGY REPORT
Specimen Collected: 2026-10-14
Patient: DOE, JOHN (SYNTHETIC RECORD)

Test Name              In Range    Out Of Range    Reference Range    Units
HEMOGLOBIN A1c                     6.1             4.0 - 5.6          %
FASTING GLUCOSE        94                          70 - 99            mg/dL
TOTAL CHOLESTEROL      184                         <200               mg/dL
HDL CHOLESTEROL        46                          >40                mg/dL
TRIGLYCERIDES                      162             <150               mg/dL
SERUM CREATININE       0.9                         0.7 - 1.3          mg/dL
eGFR                   88                          >60                mL/min/1.73m2
TSH                    2.1                         0.4 - 4.0          uIU/mL
`;

test("Extracts clinical biomarkers and detects facility & collection date", () => {
  const result = parseLabTextFallback(SYNTHETIC_QUEST_PANEL, "rep_test_01");
  assert.equal(result.success, true);
  assert.equal(result.detectedFacility, "Quest Diagnostics");
  assert.equal(result.collectionDate, "2026-10-14");
  assert.ok(result.candidates.length >= 6);
  assert.ok(result.overallConfidence > 0.8);
});

test("Accurately identifies out-of-range clinical flags", () => {
  const result = parseLabTextFallback(SYNTHETIC_QUEST_PANEL, "rep_test_01");

  const a1c = result.candidates.find((c) => c.canonicalName === "Hemoglobin A1c");
  assert.ok(a1c);
  assert.equal(a1c.numericValue, 6.1);
  assert.equal(a1c.unit, "%");
  assert.equal(a1c.isOutOfRange, true);

  const glucose = result.candidates.find((c) => c.canonicalName === "Fasting Glucose");
  assert.ok(glucose);
  assert.equal(glucose.numericValue, 94.0);
  assert.equal(glucose.isOutOfRange, false);
});

test("Handles empty or unparseable text safely without crashing", () => {
  const emptyResult = parseLabTextFallback("", "rep_empty");
  assert.equal(emptyResult.success, false);
  assert.equal(emptyResult.candidates.length, 0);
  assert.equal(emptyResult.overallConfidence, 0.0);
});

// -----------------------------------------------------------------------------
// Suite 3: Zod Validation Schemas
// -----------------------------------------------------------------------------
console.log("\nSuite 3: Runtime Zod Schemas Validation");

import {
  CreateMedicationSchema,
  LogDoseSchema,
  CreateCaregiverInvitationSchema,
} from "../src/lib/validation/schemas.ts";

test("Validates conforming medication schema", () => {
  const valid = {
    name: "Metformin",
    form: "TABLET",
    strength: "500 mg",
    instructions: "Take with food",
    colorTag: "#0f766e",
    startDate: "2026-01-01",
    schedule: {
      frequencyType: "DAILY",
      doseTimes: ["08:00", "20:00"],
      dosageQuantity: "1 tablet",
    },
  };

  const parsed = CreateMedicationSchema.safeParse(valid);
  assert.equal(parsed.success, true);
});

test("Rejects malformed medication data with invalid date or missing strength", () => {
  const invalid = {
    name: "",
    form: "TABLET",
    strength: "",
    startDate: "not-a-date",
  };

  const parsed = CreateMedicationSchema.safeParse(invalid);
  assert.equal(parsed.success, false);
});

test("Validates dose log schema with valid status and reason code", () => {
  const valid = {
    medicationId: "med_1",
    scheduleId: "sched_1",
    medicationName: "Metformin",
    scheduledTime: "08:00",
    scheduledDate: "2026-10-14",
    status: "SKIPPED",
    skipReason: "FASTING",
  };

  const parsed = LogDoseSchema.safeParse(valid);
  assert.equal(parsed.success, true);
});

test("Rejects caregiver invitation with invalid email address", () => {
  const invalid = {
    caregiverEmail: "invalid-email-address",
    permissions: ["VIEW_SCHEDULE"],
  };

  const parsed = CreateCaregiverInvitationSchema.safeParse(invalid);
  assert.equal(parsed.success, false);
});

// -----------------------------------------------------------------------------
// Suite 4: Internationalization (i18n) & Arabic Localization
// -----------------------------------------------------------------------------
console.log("\nSuite 4: Internationalization (i18n) & Arabic Localization");

import {
  translations,
  translateMedicationName,
  translateBiomarkerName,
} from "../src/lib/i18n/translations.ts";

test("Translations dictionary includes required bilingual sections in English and Arabic", () => {
  assert.equal(typeof translations.en, "object");
  assert.equal(typeof translations.ar, "object");

  const requiredSections = [
    "common",
    "nav",
    "dashboard",
    "reminders",
    "medications",
    "schedules",
    "doseHistory",
    "labReports",
    "labTrends",
    "caregivers",
    "settings",
    "auth",
    "landing",
  ];

  for (const sec of requiredSections) {
    assert.ok(translations.en[sec], `English section ${sec} must be defined`);
    assert.ok(translations.ar[sec], `Arabic section ${sec} must be defined`);
    assert.ok(Object.keys(translations.ar[sec]).length > 0, `Arabic section ${sec} must have keys`);
  }

  // Google sign-in localized keys
  assert.equal(translations.en.auth.continueWithGoogle, "Continue with Google");
  assert.equal(translations.ar.auth.continueWithGoogle, "المتابعة باستخدام Google");
  assert.ok(translations.en.auth.googleSignInFailed);
  assert.ok(translations.ar.auth.googleSignInFailed);
});

test("translateMedicationName maps drug names accurately based on language", () => {
  const enName = translateMedicationName("Metformin", "en");
  assert.equal(enName, "Metformin");

  const arName = translateMedicationName("Metformin", "ar");
  assert.ok(arName.includes("ميتفورمين"));
  assert.ok(arName.includes("Metformin"));

  const unknownName = translateMedicationName("NovelDrugXYZ", "ar");
  assert.equal(unknownName, "NovelDrugXYZ");
});

test("translateBiomarkerName maps clinical laboratory terms to authentic Arabic", () => {
  const hba1cAr = translateBiomarkerName("Hemoglobin A1c", "ar");
  assert.ok(hba1cAr.includes("السكر التراكمي"));

  const glucoseAr = translateBiomarkerName("Fasting Glucose", "ar");
  assert.ok(glucoseAr.includes("سكر الدم الصائم"));
});

// -----------------------------------------------------------------------------
// Summary
// -----------------------------------------------------------------------------
console.log("\n====================================================");
console.log(`TOTAL TESTS: ${passed + failed}`);
console.log(`PASSED: ${passed}`);
console.log(`FAILED: ${failed}`);
console.log("====================================================");

if (failed > 0) {
  process.exit(1);
}
