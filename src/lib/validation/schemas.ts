/**
 * Shared Zod Runtime Validation Schemas
 * Smart Medication Adherence Platform
 */

import { z } from "zod";

// --- Medication Schemas ---

export const MedicationFormEnum = z.enum([
  'TABLET',
  'CAPSULE',
  'LIQUID',
  'INJECTION',
  'INHALER',
  'DROPS',
  'PATCH',
  'OTHER'
]);

export const CreateMedicationSchema = z.object({
  name: z.string().trim().min(1, "Medication name is required").max(100),
  form: MedicationFormEnum,
  strength: z.string().trim().min(1, "Strength is required").max(50),
  instructions: z.string().trim().max(500).optional(),
  prescribedBy: z.string().trim().max(100).optional(),
  rxNumber: z.string().trim().max(50).optional(),
  colorTag: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be valid hex color").default("#0f766e"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD date"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  schedule: z.object({
    frequencyType: z.enum(['DAILY', 'SPECIFIC_DAYS', 'INTERVAL_DAYS', 'AS_NEEDED']),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
    intervalDays: z.number().int().positive().optional(),
    doseTimes: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM")).min(1, "At least one dose time required"),
    dosageQuantity: z.string().default("1 dose")
  }).optional()
});

export type CreateMedicationInput = z.infer<typeof CreateMedicationSchema>;

export const UpdateMedicationSchema = CreateMedicationSchema.partial().extend({
  id: z.string().min(1, "Medication ID is required"),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'DISCONTINUED']).optional()
});

export type UpdateMedicationInput = z.infer<typeof UpdateMedicationSchema>;

// --- Schedule Schemas ---

export const CreateScheduleSchema = z.object({
  medicationId: z.string().min(1, "Medication ID required"),
  frequencyType: z.enum(['DAILY', 'SPECIFIC_DAYS', 'INTERVAL_DAYS', 'AS_NEEDED']),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
  intervalDays: z.number().int().positive().optional(),
  doseTimes: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1),
  dosageQuantity: z.string().min(1, "Dose quantity required"),
  timeZone: z.string().default("UTC")
});

export type CreateScheduleInput = z.infer<typeof CreateScheduleSchema>;

// --- Dose Adherence Schemas ---

export const LogDoseSchema = z.object({
  medicationId: z.string().min(1),
  scheduleId: z.string().min(1),
  medicationName: z.string().min(1),
  scheduledTime: z.string(), // ISO string or HH:MM
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['TAKEN', 'SKIPPED', 'MISSED']),
  actualTakenAt: z.string().optional(),
  skipReason: z.enum(['SIDE_EFFECTS', 'FASTING', 'OUT_OF_MEDICATION', 'FORGOT', 'DOCTOR_ADVISED', 'OTHER']).optional(),
  notes: z.string().max(500).optional()
});

export type LogDoseInput = z.infer<typeof LogDoseSchema>;

// --- Laboratory Schemas ---

export const ConfirmLabBiomarkerSchema = z.object({
  candidateId: z.string().optional(),
  testName: z.string().min(1, "Biomarker name required").max(100),
  testCode: z.string().optional(),
  numericValue: z.number({ invalid_type_error: "Must be a valid numeric value" }),
  unit: z.string().min(1, "Unit is required").max(30),
  referenceLow: z.number().nullable().optional(),
  referenceHigh: z.number().nullable().optional(),
  isOutOfRange: z.boolean().default(false)
});

export const ConfirmLabResultsSchema = z.object({
  reportId: z.string().min(1),
  collectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  labFacility: z.string().max(100).optional(),
  results: z.array(ConfirmLabBiomarkerSchema).min(1, "At least one biomarker must be confirmed")
});

export type ConfirmLabResultsInput = z.infer<typeof ConfirmLabResultsSchema>;

// --- Caregiver Schemas ---

export const CreateCaregiverInvitationSchema = z.object({
  caregiverEmail: z.string().email("Must be a valid email address"),
  permissions: z.array(z.enum(['VIEW_SCHEDULE', 'VIEW_DOSE_LOGS', 'VIEW_LAB_RESULTS'])).min(1, "Must select at least one permission scope")
});

export type CreateCaregiverInvitationInput = z.infer<typeof CreateCaregiverInvitationSchema>;
