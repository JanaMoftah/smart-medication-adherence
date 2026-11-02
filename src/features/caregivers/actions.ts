/**
 * Caregiver Network & Invitation Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { CaregiverRelationship, CaregiverInvitation, CaregiverScope } from "@/types";
import { CreateCaregiverInvitationInput } from "@/lib/validation/schemas";

// Initial demo caregiver relationship: Sarah Vance (daughter & caregiver)
const INITIAL_DEMO_CAREGIVERS: CaregiverRelationship[] = [
  {
    id: "demo_rel_sarah_eleanor",
    patientUserId: "demo_patient_eleanor",
    caregiverUserId: "demo_caregiver_sarah",
    caregiverEmail: "sarah.vance@example.com",
    patientName: "Eleanor Vance",
    permissions: ["VIEW_SCHEDULE", "VIEW_DOSE_LOGS"],
    status: "ACTIVE",
    createdAt: "2026-03-01T10:00:00Z",
    updatedAt: "2026-03-01T10:00:00Z",
  },
];

function getDemoCaregiverStore(): CaregiverRelationship[] {
  if (typeof window === "undefined") return INITIAL_DEMO_CAREGIVERS;
  const stored = localStorage.getItem("smart_med_demo_caregivers");
  return stored ? JSON.parse(stored) : INITIAL_DEMO_CAREGIVERS;
}

function saveDemoCaregiverStore(rels: CaregiverRelationship[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_caregivers", JSON.stringify(rels));
  }
}

export async function getCaregiverRelationships(userId: string): Promise<CaregiverRelationship[]> {
  if (userId.startsWith("demo_")) {
    const rels = getDemoCaregiverStore();
    return rels.filter((r) => r.patientUserId === userId || r.caregiverUserId === userId);
  }

  try {
    const colRef = collection(db, "caregiverRelationships");
    const snap = await getDocs(query(colRef, where("patientUserId", "==", userId)));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<CaregiverRelationship, "id">) }));
  } catch (err) {
    console.error("Error fetching caregiver relationships:", err);
    return [];
  }
}

export async function createCaregiverInvitation(
  patientUserId: string,
  patientName: string,
  input: CreateCaregiverInvitationInput
): Promise<{ inviteId: string; inviteUrl: string; expiresAt: string }> {
  const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
  const inviteId = `inv_${Date.now()}`;
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

  if (patientUserId.startsWith("demo_")) {
    const inviteUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/caregivers/accept?inviteId=${inviteId}&token=${token}`;
    return { inviteId, inviteUrl, expiresAt };
  }

  // Cloud Firestore Write
  await setDoc(doc(db, "caregiverInvitations", inviteId), {
    patientUserId,
    patientName,
    caregiverEmail: input.caregiverEmail,
    tokenHash: token,
    permissions: input.permissions,
    status: "PENDING",
    expiresAt,
    createdAt: serverTimestamp(),
  });

  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || ""}/caregivers/accept?inviteId=${inviteId}&token=${token}`;
  return { inviteId, inviteUrl, expiresAt };
}

export async function revokeCaregiverAccess(relationshipId: string): Promise<void> {
  if (relationshipId.startsWith("demo_")) {
    const rels = getDemoCaregiverStore();
    const rel = rels.find((r) => r.id === relationshipId);
    if (rel) {
      rel.status = "REVOKED";
      rel.updatedAt = new Date().toISOString();
      saveDemoCaregiverStore(rels);
    }
    return;
  }

  await updateDoc(doc(db, "caregiverRelationships", relationshipId), {
    status: "REVOKED",
    updatedAt: serverTimestamp(),
  });
}
