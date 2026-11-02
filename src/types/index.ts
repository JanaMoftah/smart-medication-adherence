/**
 * Core Data Models & Type Definitions
 * Smart Medication Adherence Platform
 */

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  timeZone: string;
  createdAt: string;
  updatedAt: string;
  accountStatus: AccountStatus;
  role?: 'PATIENT' | 'CAREGIVER';
}

export type MedicationForm = 
  | 'TABLET' 
  | 'CAPSULE' 
  | 'LIQUID' 
  | 'INJECTION' 
  | 'INHALER' 
  | 'DROPS' 
  | 'PATCH' 
  | 'OTHER';

export type MedicationStatus = 'ACTIVE' | 'ARCHIVED' | 'DISCONTINUED';

export interface Medication {
  id: string;
  userId: string;
  name: string;
  form: MedicationForm;
  strength: string;
  instructions?: string;
  prescribedBy?: string;
  rxNumber?: string;
  colorTag: string;
  status: MedicationStatus;
  startDate: string; // YYYY-MM-DD
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type FrequencyType = 'DAILY' | 'SPECIFIC_DAYS' | 'INTERVAL_DAYS' | 'AS_NEEDED';

export interface MedicationSchedule {
  id: string;
  userId: string;
  medicationId: string;
  medicationName?: string;
  frequencyType: FrequencyType;
  daysOfWeek?: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  intervalDays?: number; // e.g. every 2 days
  doseTimes: string[]; // ["08:00", "20:00"] (24h format)
  dosageQuantity: string;
  timeZone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DoseStatus = 'TAKEN' | 'SKIPPED' | 'MISSED';

export type SkipReason = 
  | 'SIDE_EFFECTS' 
  | 'FASTING' 
  | 'OUT_OF_MEDICATION' 
  | 'FORGOT' 
  | 'DOCTOR_ADVISED' 
  | 'OTHER';

export interface DoseLog {
  id: string;
  userId: string;
  medicationId: string;
  scheduleId: string;
  medicationName: string;
  scheduledTime: string; // ISO 8601 UTC string
  scheduledDate: string; // YYYY-MM-DD in user's timezone
  status: DoseStatus;
  loggedAt: string;
  actualTakenAt?: string;
  skipReason?: SkipReason;
  notes?: string;
}

export type LabReportStatus = 'UPLOADED' | 'PROCESSING' | 'EXTRACTED' | 'VERIFIED' | 'FAILED';

export interface BiomarkerCandidate {
  candidateId: string;
  rawText: string;
  canonicalName: string;
  testCode?: string;
  numericValue: number;
  unit: string;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  isOutOfRange: boolean;
  confidence: number;
  ambiguities: string[];
}

export interface LabReport {
  id: string;
  userId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string;
  status: LabReportStatus;
  labFacility?: string;
  collectionDate?: string;
  rawExtraction?: {
    candidates: BiomarkerCandidate[];
    overallConfidence: number;
  };
  errorMessage?: string;
  uploadedAt: string;
  verifiedAt?: string;
}

export interface LabResult {
  id: string;
  userId: string;
  reportId: string;
  testName: string;
  testCode?: string;
  numericValue: number;
  unit: string;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  isOutOfRange: boolean;
  collectionDate: string; // YYYY-MM-DD
  verifiedAt: string;
}

export interface NotificationPreferences {
  enableInApp: boolean;
  enableWebPush: boolean;
  pushSubscription?: Record<string, unknown> | null;
  reminderLeadMinutes: number;
  quietHoursStart?: string | null; // "22:00"
  quietHoursEnd?: string | null;   // "07:00"
}

export type CaregiverScope = 'VIEW_SCHEDULE' | 'VIEW_DOSE_LOGS' | 'VIEW_LAB_RESULTS';

export interface CaregiverInvitation {
  id: string;
  patientUserId: string;
  patientName: string;
  caregiverEmail: string;
  tokenHash: string;
  permissions: CaregiverScope[];
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
}

export interface CaregiverRelationship {
  id: string;
  patientUserId: string;
  caregiverUserId: string;
  caregiverEmail: string;
  patientName: string;
  permissions: CaregiverScope[];
  status: 'ACTIVE' | 'REVOKED';
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledDoseSlot {
  slotId: string;
  medicationId: string;
  scheduleId: string;
  medicationName: string;
  form: MedicationForm;
  strength: string;
  colorTag: string;
  dosageQuantity: string;
  instructions?: string;
  scheduledTime: string; // 24h string e.g. "08:00"
  scheduledDateTime: string; // ISO 8601
  status?: DoseStatus;
  doseLogId?: string;
  actualTakenAt?: string;
}
