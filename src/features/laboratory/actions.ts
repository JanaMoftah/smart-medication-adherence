/**
 * Laboratory Report Processing & Results Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { LabReport, LabResult, BiomarkerCandidate } from "@/types";
import { ConfirmLabResultsInput } from "@/lib/validation/schemas";
import { parseLabTextFallback } from "@/lib/ai/fallback-extractor";

// Initial synthetic lab records for demo user Eleanor Vance
const INITIAL_DEMO_REPORTS: LabReport[] = [
  {
    id: "rep_quest_01",
    userId: "demo_patient_eleanor",
    fileName: "Quest_Diagnostics_Quarterly_Panel_2026.pdf",
    fileSize: 428000,
    mimeType: "application/pdf",
    storagePath: "users/demo_patient_eleanor/labReports/rep_quest_01/Quest_Diagnostics_Quarterly_Panel_2026.pdf",
    status: "VERIFIED",
    labFacility: "Quest Diagnostics",
    collectionDate: "2026-10-14",
    uploadedAt: "2026-10-14T10:30:00Z",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
];

const INITIAL_DEMO_RESULTS: LabResult[] = [
  // HbA1c trajectory (3 quarterly data points for charting)
  {
    id: "res_hba1c_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_hist_01",
    testName: "Hemoglobin A1c",
    testCode: "4548-4",
    numericValue: 6.8,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-04-10",
    verifiedAt: "2026-04-10T12:00:00Z",
  },
  {
    id: "res_hba1c_02",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_hist_02",
    testName: "Hemoglobin A1c",
    testCode: "4548-4",
    numericValue: 6.4,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-07-12",
    verifiedAt: "2026-07-12T12:00:00Z",
  },
  {
    id: "res_hba1c_03",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Hemoglobin A1c",
    testCode: "4548-4",
    numericValue: 6.1,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
  // Fasting Glucose
  {
    id: "res_glucose_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Fasting Glucose",
    testCode: "1558-6",
    numericValue: 94.0,
    unit: "mg/dL",
    referenceLow: 70.0,
    referenceHigh: 99.0,
    isOutOfRange: false,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
  // Total Cholesterol
  {
    id: "res_chol_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Total Cholesterol",
    testCode: "2093-3",
    numericValue: 184.0,
    unit: "mg/dL",
    referenceLow: null,
    referenceHigh: 200.0,
    isOutOfRange: false,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
  // Serum Creatinine
  {
    id: "res_creat_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Serum Creatinine",
    testCode: "2160-0",
    numericValue: 0.9,
    unit: "mg/dL",
    referenceLow: 0.7,
    referenceHigh: 1.3,
    isOutOfRange: false,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
];

function getDemoLabStore() {
  if (typeof window === "undefined") {
    return { reports: INITIAL_DEMO_REPORTS, results: INITIAL_DEMO_RESULTS };
  }
  const storedRep = localStorage.getItem("smart_med_demo_lab_reports");
  const storedRes = localStorage.getItem("smart_med_demo_lab_results");
  return {
    reports: storedRep ? JSON.parse(storedRep) : INITIAL_DEMO_REPORTS,
    results: storedRes ? JSON.parse(storedRes) : INITIAL_DEMO_RESULTS,
  };
}

function saveDemoLabStore(reports: LabReport[], results: LabResult[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_lab_reports", JSON.stringify(reports));
    localStorage.setItem("smart_med_demo_lab_results", JSON.stringify(results));
  }
}

export async function getLabReports(userId: string): Promise<LabReport[]> {
  if (userId.startsWith("demo_")) {
    const { reports } = getDemoLabStore();
    return reports.filter((r: LabReport) => r.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "labReports");
    const snap = await getDocs(query(colRef, orderBy("uploadedAt", "desc")));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<LabReport, "id">) }));
  } catch (err) {
    console.error("Error fetching lab reports:", err);
    return [];
  }
}

export async function getLabReportById(userId: string, reportId: string): Promise<LabReport | null> {
  if (userId.startsWith("demo_")) {
    const { reports } = getDemoLabStore();
    return reports.find((r: LabReport) => r.id === reportId) || null;
  }

  try {
    const docRef = doc(db, "users", userId, "labReports", reportId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<LabReport, "id">) };
  } catch (err) {
    console.error("Error fetching report by ID:", err);
    return null;
  }
}

export async function processLabReportExtraction(
  userId: string,
  reportId: string,
  rawText: string
): Promise<{ candidates: BiomarkerCandidate[]; facility?: string; collectionDate?: string }> {
  // Use fallback extractor for deterministic speed
  const result = parseLabTextFallback(rawText, reportId);

  if (userId.startsWith("demo_")) {
    const { reports, results } = getDemoLabStore();
    const rep = reports.find((r: LabReport) => r.id === reportId);
    if (rep) {
      rep.status = "EXTRACTED";
      rep.labFacility = result.detectedFacility;
      rep.collectionDate = result.collectionDate;
      rep.rawExtraction = {
        candidates: result.candidates,
        overallConfidence: result.overallConfidence,
      };
      saveDemoLabStore(reports, results);
    }
  } else {
    await updateDoc(doc(db, "users", userId, "labReports", reportId), {
      status: "EXTRACTED",
      labFacility: result.detectedFacility || null,
      collectionDate: result.collectionDate || null,
      rawExtraction: {
        candidates: result.candidates,
        overallConfidence: result.overallConfidence,
      },
    });
  }

  return {
    candidates: result.candidates,
    facility: result.detectedFacility,
    collectionDate: result.collectionDate,
  };
}

export async function confirmLabResults(
  userId: string,
  input: ConfirmLabResultsInput
): Promise<void> {
  if (userId.startsWith("demo_")) {
    const { reports, results } = getDemoLabStore();
    
    // Add verified results
    for (const item of input.results) {
      const newResult: LabResult = {
        id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId,
        reportId: input.reportId,
        testName: item.testName,
        testCode: item.testCode,
        numericValue: item.numericValue,
        unit: item.unit,
        referenceLow: item.referenceLow,
        referenceHigh: item.referenceHigh,
        isOutOfRange: item.isOutOfRange,
        collectionDate: input.collectionDate,
        verifiedAt: new Date().toISOString(),
      };
      results.push(newResult);
    }

    // Update report status
    const rep = reports.find((r: LabReport) => r.id === input.reportId);
    if (rep) {
      rep.status = "VERIFIED";
      rep.verifiedAt = new Date().toISOString();
      if (input.labFacility) rep.labFacility = input.labFacility;
    }

    saveDemoLabStore(reports, results);
    return;
  }

  // Cloud Firestore Batch Write
  for (const item of input.results) {
    await addDoc(collection(db, "users", userId, "labResults"), {
      userId,
      reportId: input.reportId,
      testName: item.testName,
      testCode: item.testCode || null,
      numericValue: item.numericValue,
      unit: item.unit,
      referenceLow: item.referenceLow ?? null,
      referenceHigh: item.referenceHigh ?? null,
      isOutOfRange: item.isOutOfRange,
      collectionDate: input.collectionDate,
      verifiedAt: serverTimestamp(),
    });
  }

  await updateDoc(doc(db, "users", userId, "labReports", input.reportId), {
    status: "VERIFIED",
    verifiedAt: serverTimestamp(),
  });
}

export async function getConfirmedLabResults(userId: string): Promise<LabResult[]> {
  if (userId.startsWith("demo_")) {
    const { results } = getDemoLabStore();
    return results.filter((r: LabResult) => r.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "labResults");
    const snap = await getDocs(query(colRef, orderBy("collectionDate", "asc")));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<LabResult, "id">) }));
  } catch (err) {
    console.error("Error fetching lab results:", err);
    return [];
  }
}
