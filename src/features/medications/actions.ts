/**
 * Medication Data Access & Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { Medication, MedicationSchedule } from "@/types";
import { CreateMedicationInput, UpdateMedicationInput } from "@/lib/validation/schemas";

// In-memory synthetic demo store for Eleanor Vance (Offline/Demo Mode)
const INITIAL_DEMO_MEDICATIONS: Medication[] = [
  {
    id: "med_metformin_01",
    userId: "demo_patient_eleanor",
    name: "Metformin HCl",
    form: "TABLET",
    strength: "500 mg",
    instructions: "Take 1 tablet twice daily with morning and evening meals.",
    prescribedBy: "Dr. Evelyn Reed, MD",
    rxNumber: "RX-8849201",
    colorTag: "#0f766e",
    status: "ACTIVE",
    startDate: "2026-01-01",
    createdAt: "2026-01-01T08:00:00Z",
    updatedAt: "2026-10-15T10:00:00Z",
  },
  {
    id: "med_lisinopril_02",
    userId: "demo_patient_eleanor",
    name: "Lisinopril",
    form: "TABLET",
    strength: "10 mg",
    instructions: "Take 1 tablet once daily in the morning.",
    prescribedBy: "Dr. Evelyn Reed, MD",
    rxNumber: "RX-4491023",
    colorTag: "#2563eb",
    status: "ACTIVE",
    startDate: "2026-02-15",
    createdAt: "2026-02-15T09:00:00Z",
    updatedAt: "2026-09-20T14:00:00Z",
  },
  {
    id: "med_atorvastatin_03",
    userId: "demo_patient_eleanor",
    name: "Atorvastatin Calcium",
    form: "TABLET",
    strength: "20 mg",
    instructions: "Take 1 tablet at bedtime.",
    prescribedBy: "Dr. Evelyn Reed, MD",
    rxNumber: "RX-7731920",
    colorTag: "#7c3aed",
    status: "ACTIVE",
    startDate: "2026-03-01",
    createdAt: "2026-03-01T20:00:00Z",
    updatedAt: "2026-10-01T12:00:00Z",
  },
];

const INITIAL_DEMO_SCHEDULES: MedicationSchedule[] = [
  {
    id: "sched_metformin_01",
    userId: "demo_patient_eleanor",
    medicationId: "med_metformin_01",
    medicationName: "Metformin HCl",
    frequencyType: "DAILY",
    doseTimes: ["08:00", "20:00"],
    dosageQuantity: "1 tablet",
    timeZone: "America/New_York",
    active: true,
    createdAt: "2026-01-01T08:00:00Z",
    updatedAt: "2026-01-01T08:00:00Z",
  },
  {
    id: "sched_lisinopril_02",
    userId: "demo_patient_eleanor",
    medicationId: "med_lisinopril_02",
    medicationName: "Lisinopril",
    frequencyType: "DAILY",
    doseTimes: ["08:00"],
    dosageQuantity: "1 tablet",
    timeZone: "America/New_York",
    active: true,
    createdAt: "2026-02-15T09:00:00Z",
    updatedAt: "2026-02-15T09:00:00Z",
  },
  {
    id: "sched_atorvastatin_03",
    userId: "demo_patient_eleanor",
    medicationId: "med_atorvastatin_03",
    medicationName: "Atorvastatin Calcium",
    frequencyType: "DAILY",
    doseTimes: ["21:00"],
    dosageQuantity: "1 tablet",
    timeZone: "America/New_York",
    active: true,
    createdAt: "2026-03-01T20:00:00Z",
    updatedAt: "2026-03-01T20:00:00Z",
  },
];

function getDemoStore() {
  if (typeof window === "undefined") {
    return { meds: INITIAL_DEMO_MEDICATIONS, scheds: INITIAL_DEMO_SCHEDULES };
  }
  const storedMeds = localStorage.getItem("smart_med_demo_medications");
  const storedScheds = localStorage.getItem("smart_med_demo_schedules");
  return {
    meds: storedMeds ? JSON.parse(storedMeds) : INITIAL_DEMO_MEDICATIONS,
    scheds: storedScheds ? JSON.parse(storedScheds) : INITIAL_DEMO_SCHEDULES,
  };
}

function saveDemoStore(meds: Medication[], scheds: MedicationSchedule[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_medications", JSON.stringify(meds));
    localStorage.setItem("smart_med_demo_schedules", JSON.stringify(scheds));
  }
}

export async function getMedications(userId: string): Promise<Medication[]> {
  if (userId.startsWith("demo_")) {
    const { meds } = getDemoStore();
    return meds.filter((m: Medication) => m.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "medications");
    const snap = await getDocs(query(colRef, orderBy("startDate", "desc")));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<Medication, "id">) }));
  } catch (err) {
    console.error("Error fetching medications from Firestore:", err);
    return [];
  }
}

export async function getSchedules(userId: string): Promise<MedicationSchedule[]> {
  if (userId.startsWith("demo_")) {
    const { scheds } = getDemoStore();
    return scheds.filter((s: MedicationSchedule) => s.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "schedules");
    const snap = await getDocs(colRef);
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<MedicationSchedule, "id">) }));
  } catch (err) {
    console.error("Error fetching schedules from Firestore:", err);
    return [];
  }
}

export async function createMedication(
  userId: string,
  input: CreateMedicationInput
): Promise<{ medicationId: string; scheduleId?: string }> {
  if (userId.startsWith("demo_")) {
    const { meds, scheds } = getDemoStore();
    const newMedId = `med_${Date.now()}`;
    const newMed: Medication = {
      id: newMedId,
      userId,
      name: input.name,
      form: input.form,
      strength: input.strength,
      instructions: input.instructions,
      prescribedBy: input.prescribedBy,
      rxNumber: input.rxNumber,
      colorTag: input.colorTag || "#0f766e",
      status: "ACTIVE",
      startDate: input.startDate,
      endDate: input.endDate || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    meds.push(newMed);

    let createdScheduleId: string | undefined;
    if (input.schedule) {
      createdScheduleId = `sched_${Date.now()}`;
      const newSched: MedicationSchedule = {
        id: createdScheduleId,
        userId,
        medicationId: newMedId,
        medicationName: input.name,
        frequencyType: input.schedule.frequencyType,
        daysOfWeek: input.schedule.daysOfWeek,
        intervalDays: input.schedule.intervalDays,
        doseTimes: input.schedule.doseTimes,
        dosageQuantity: input.schedule.dosageQuantity,
        timeZone: "UTC",
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      scheds.push(newSched);
    }
    saveDemoStore(meds, scheds);
    return { medicationId: newMedId, scheduleId: createdScheduleId };
  }

  // Firestore write
  const medRef = await addDoc(collection(db, "users", userId, "medications"), {
    userId,
    name: input.name,
    form: input.form,
    strength: input.strength,
    instructions: input.instructions || "",
    prescribedBy: input.prescribedBy || "",
    rxNumber: input.rxNumber || "",
    colorTag: input.colorTag || "#0f766e",
    status: "ACTIVE",
    startDate: input.startDate,
    endDate: input.endDate || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  let scheduleId: string | undefined;
  if (input.schedule) {
    const schedRef = await addDoc(collection(db, "users", userId, "schedules"), {
      userId,
      medicationId: medRef.id,
      medicationName: input.name,
      frequencyType: input.schedule.frequencyType,
      daysOfWeek: input.schedule.daysOfWeek || [],
      intervalDays: input.schedule.intervalDays || 1,
      doseTimes: input.schedule.doseTimes,
      dosageQuantity: input.schedule.dosageQuantity,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    scheduleId = schedRef.id;
  }

  return { medicationId: medRef.id, scheduleId };
}

export async function updateMedicationStatus(
  userId: string,
  medicationId: string,
  status: "ACTIVE" | "ARCHIVED" | "DISCONTINUED"
): Promise<void> {
  if (userId.startsWith("demo_")) {
    const { meds, scheds } = getDemoStore();
    const index = meds.findIndex((m: Medication) => m.id === medicationId);
    if (index !== -1) {
      meds[index].status = status;
      meds[index].updatedAt = new Date().toISOString();
      saveDemoStore(meds, scheds);
    }
    return;
  }

  await updateDoc(doc(db, "users", userId, "medications", medicationId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Seeds starter clinical prescriptions directly into the user's real Cloud Firestore database.
 * This allows real users to test live adherence features immediately without manual typing.
 */
export async function seedStarterMedications(userId: string): Promise<void> {
  const starterMeds: CreateMedicationInput[] = [
    {
      name: "Metformin HCl",
      form: "TABLET",
      strength: "500 mg",
      instructions: "Take 1 tablet twice daily with morning and evening meals.",
      prescribedBy: "Dr. Evelyn Reed, MD",
      rxNumber: "RX-8849201",
      colorTag: "#0f766e",
      startDate: new Date().toISOString().split("T")[0],
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["08:00", "20:00"],
        dosageQuantity: "1 tablet",
      },
    },
    {
      name: "Lisinopril",
      form: "TABLET",
      strength: "10 mg",
      instructions: "Take 1 tablet once daily in the morning.",
      prescribedBy: "Dr. Evelyn Reed, MD",
      rxNumber: "RX-4491023",
      colorTag: "#2563eb",
      startDate: new Date().toISOString().split("T")[0],
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["08:00"],
        dosageQuantity: "1 tablet",
      },
    },
    {
      name: "Atorvastatin Calcium",
      form: "TABLET",
      strength: "20 mg",
      instructions: "Take 1 tablet at bedtime.",
      prescribedBy: "Dr. Evelyn Reed, MD",
      rxNumber: "RX-7731920",
      colorTag: "#7c3aed",
      startDate: new Date().toISOString().split("T")[0],
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["21:00"],
        dosageQuantity: "1 tablet",
      },
    },
  ];

  for (const med of starterMeds) {
    await createMedication(userId, med);
  }
}
