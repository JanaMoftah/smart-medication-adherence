"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Pill, Clock, ArrowLeft, Check, Sparkles } from "lucide-react";
import { createMedication } from "@/features/medications/actions";
import { MedicationForm } from "@/types";

const COLOR_OPTIONS = [
  "#0f766e", // Teal
  "#2563eb", // Blue
  "#7c3aed", // Purple
  "#d97706", // Amber
  "#dc2626", // Red
  "#059669", // Emerald
  "#475569", // Slate
];

const FORM_OPTIONS: MedicationForm[] = [
  "TABLET",
  "CAPSULE",
  "LIQUID",
  "INJECTION",
  "INHALER",
  "DROPS",
  "PATCH",
  "OTHER",
];

export default function NewMedicationPage() {
  const router = useRouter();
  const { profile } = useAuth();

  const [name, setName] = useState("");
  const [form, setForm] = useState<MedicationForm>("TABLET");
  const [strength, setStrength] = useState("");
  const [instructions, setInstructions] = useState("");
  const [prescribedBy, setPrescribedBy] = useState("");
  const [rxNumber, setRxNumber] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState("");
  const [colorTag, setColorTag] = useState(COLOR_OPTIONS[0]);

  // Schedule Fields
  const [frequencyType, setFrequencyType] = useState<"DAILY" | "SPECIFIC_DAYS" | "INTERVAL_DAYS" | "AS_NEEDED">("DAILY");
  const [doseTimes, setDoseTimes] = useState<string[]>(["08:00"]);
  const [dosageQuantity, setDosageQuantity] = useState("1 tablet");
  const [intervalDays, setIntervalDays] = useState(1);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAddTime = () => {
    setDoseTimes([...doseTimes, "20:00"]);
  };

  const handleRemoveTime = (index: number) => {
    if (doseTimes.length <= 1) return;
    setDoseTimes(doseTimes.filter((_, i) => i !== index));
  };

  const handleTimeChange = (index: number, val: string) => {
    const updated = [...doseTimes];
    updated[index] = val;
    setDoseTimes(updated);
  };

  const handleQuickOCRPrepopulate = () => {
    setName("Metformin Hydrochloride");
    setStrength("500 mg");
    setForm("TABLET");
    setInstructions("Take with morning and evening meals");
    setDoseTimes(["08:00", "20:00"]);
    setDosageQuantity("1 tablet");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!profile?.uid) {
      setError("User session missing. Please sign in again.");
      return;
    }

    if (!name.trim() || !strength.trim()) {
      setError("Medication name and strength are required.");
      return;
    }

    setLoading(true);
    try {
      await createMedication(profile.uid, {
        name: name.trim(),
        form,
        strength: strength.trim(),
        instructions: instructions.trim() || undefined,
        prescribedBy: prescribedBy.trim() || undefined,
        rxNumber: rxNumber.trim() || undefined,
        startDate,
        endDate: endDate || undefined,
        colorTag,
        schedule: {
          frequencyType,
          doseTimes,
          dosageQuantity,
          intervalDays: frequencyType === "INTERVAL_DAYS" ? intervalDays : undefined,
        },
      });

      router.push("/medications");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record medication";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6 w-full min-w-0">
        {/* Navigation Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            href="/medications"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to Medications
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleQuickOCRPrepopulate}
            className="text-xs gap-1.5 text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 self-start sm:self-auto min-h-[44px]"
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto-Fill Demo Package
          </Button>
        </div>

        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <CardTitle className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              Add Prescription or Medication
            </CardTitle>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Define drug strength, patient instructions, and scheduled reminder times
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            {error && <Alert variant="danger" className="mb-6">{error}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Section 1: Medication Core */}
              <div className="space-y-4">
                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  1. Drug Details
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Medication Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Metformin, Lisinopril"
                    required
                  />

                  <Input
                    label="Strength / Dosage"
                    value={strength}
                    onChange={(e) => setStrength(e.target.value)}
                    placeholder="e.g. 500 mg, 10 mcg, 5 ml"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                      Dosage Form
                    </label>
                    <select
                      value={form}
                      onChange={(e) => setForm(e.target.value as MedicationForm)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-base text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none min-h-[44px]"
                    >
                      {FORM_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Color Tag Picker */}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                      Color Identifier Tag
                    </label>
                    <div className="flex flex-wrap items-center gap-2 pt-1.5">
                      {COLOR_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColorTag(c)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          style={{ backgroundColor: c }}
                          aria-label={`Select color ${c}`}
                        >
                          {colorTag === c && <Check className="w-4 h-4 stroke-[3]" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    Prescribed Instructions (Optional)
                  </label>
                  <textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g. Take 1 tablet twice daily with morning and evening meals"
                    rows={2}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Prescribed By (Doctor/Clinic)"
                    value={prescribedBy}
                    onChange={(e) => setPrescribedBy(e.target.value)}
                    placeholder="e.g. Dr. Evelyn Reed"
                  />
                  <Input
                    label="Rx Prescription Number"
                    value={rxNumber}
                    onChange={(e) => setRxNumber(e.target.value)}
                    placeholder="e.g. RX-948210"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Start Date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                  <Input
                    label="End Date (Optional)"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              {/* Section 2: Scheduling & Reminders */}
              <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-6">
                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" /> 2. Schedule &amp; Cadence
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                      Frequency
                    </label>
                    <select
                      value={frequencyType}
                      onChange={(e) => setFrequencyType(e.target.value as any)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-base text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none min-h-[44px]"
                    >
                      <option value="DAILY">Every Day (Daily)</option>
                      <option value="INTERVAL_DAYS">Interval Cadence (Every X Days)</option>
                      <option value="AS_NEEDED">As Needed (PRN / No fixed time)</option>
                    </select>
                  </div>

                  <Input
                    label="Dose Quantity"
                    value={dosageQuantity}
                    onChange={(e) => setDosageQuantity(e.target.value)}
                    placeholder="e.g. 1 tablet, 2 capsules, 10 ml"
                  />
                </div>

                {frequencyType === "INTERVAL_DAYS" && (
                  <div className="space-y-1.5">
                    <Input
                      label="Day Interval (e.g. 3 = every 3 days)"
                      type="number"
                      min={2}
                      max={30}
                      value={intervalDays}
                      onChange={(e) => setIntervalDays(parseInt(e.target.value) || 2)}
                    />
                  </div>
                )}

                {frequencyType !== "AS_NEEDED" && (
                  <div className="space-y-3 bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Dose Times of Day (24h or AM/PM)
                    </label>
                    <div className="space-y-2">
                      {doseTimes.map((time, idx) => (
                        <div key={idx} className="flex flex-wrap items-center gap-3">
                          <input
                            type="time"
                            value={time}
                            onChange={(e) => handleTimeChange(idx, e.target.value)}
                            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none min-h-[44px]"
                            required
                          />
                          {doseTimes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTime(idx)}
                              className="text-xs text-rose-600 hover:text-rose-800 font-semibold px-2 py-2 min-h-[44px]"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddTime}
                      className="text-xs mt-2 min-h-[44px]"
                    >
                      + Add Another Time of Day
                    </Button>
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3">
                <Link href="/medications" className="w-full sm:w-auto">
                  <Button type="button" variant="outline" className="w-full sm:w-auto min-h-[44px]">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" variant="primary" isLoading={loading} className="w-full sm:w-auto min-h-[44px]">
                  Save Medication &amp; Schedule
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
