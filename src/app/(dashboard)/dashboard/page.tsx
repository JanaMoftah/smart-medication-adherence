"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import {
  HeartPulse,
  Pill,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  FileText,
  CalendarCheck2,
  Users,
} from "lucide-react";
import { Medication, MedicationSchedule, ScheduledDoseSlot, DoseLog, LabReport } from "@/types";
import { getMedications, getSchedules } from "@/features/medications/actions";
import { getDoseLogs, logDose } from "@/features/dose-logs/actions";
import { getLabReports } from "@/features/laboratory/actions";
import { generateDailySlots, calculateAdherenceMetrics, getLocalDateString } from "@/lib/dates/timezone";
import { ActiveReminderAlert } from "@/components/reminders/active-reminder-alert";
import Link from "next/link";

export default function DashboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Skip Modal State
  const [skipModalSlot, setSkipModalSlot] = useState<ScheduledDoseSlot | null>(null);
  const [skipReason, setSkipReason] = useState<string>("FORGOT");
  const [skipNote, setSkipNote] = useState<string>("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const todayStr = getLocalDateString(new Date(), profile?.timeZone);

  useEffect(() => {
    if (!authLoading && !user && !profile) {
      router.push("/login");
      return;
    }

    if (profile?.uid) {
      loadDashboardData(profile.uid);
    }
  }, [authLoading, user, profile, router]);

  const loadDashboardData = async (uid: string) => {
    setIsLoading(true);
    try {
      const [meds, scheds, logs, reps] = await Promise.all([
        getMedications(uid),
        getSchedules(uid),
        getDoseLogs(uid, 30),
        getLabReports(uid),
      ]);
      setMedications(meds);
      setSchedules(scheds);
      setDoseLogs(logs);
      setLabReports(reps);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTakeDose = async (slot: ScheduledDoseSlot) => {
    if (!profile?.uid) return;
    setActionLoading(slot.slotId);
    try {
      await logDose(profile.uid, {
        medicationId: slot.medicationId,
        scheduleId: slot.scheduleId,
        medicationName: slot.medicationName,
        scheduledTime: slot.scheduledTime,
        scheduledDate: todayStr,
        status: "TAKEN",
      });
      await loadDashboardData(profile.uid);
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmSkip = async () => {
    if (!profile?.uid || !skipModalSlot) return;
    setActionLoading(skipModalSlot.slotId);
    try {
      await logDose(profile.uid, {
        medicationId: skipModalSlot.medicationId,
        scheduleId: skipModalSlot.scheduleId,
        medicationName: skipModalSlot.medicationName,
        scheduledTime: skipModalSlot.scheduledTime,
        scheduledDate: todayStr,
        status: "SKIPPED",
        skipReason: skipReason as any,
        notes: skipNote || undefined,
      });
      setSkipModalSlot(null);
      await loadDashboardData(profile.uid);
    } finally {
      setActionLoading(null);
    }
  };

  const todaySlots = generateDailySlots(medications, schedules, todayStr, doseLogs);
  const takenCount = todaySlots.filter((s) => s.status === "TAKEN").length;
  const skippedCount = todaySlots.filter((s) => s.status === "SKIPPED").length;
  const metrics = calculateAdherenceMetrics(todaySlots.length, takenCount, skippedCount);

  const pendingLabReviews = labReports.filter((r) => r.status === "EXTRACTED");

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Good day, {profile?.displayName?.split(" ")[0] || "Patient"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Here is your scheduled medication and health overview for today,{" "}
              <span className="font-semibold text-slate-700">{todayStr}</span>.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/medications/new">
              <Button variant="primary" size="sm" className="gap-2">
                <Pill className="w-4 h-4" /> Add Medication
              </Button>
            </Link>
          </div>
        </div>

        {/* Real-time Dose Reminder Alert Banner */}
        <ActiveReminderAlert slots={todaySlots} onTakeDose={handleTakeDose} />

        {/* Pending Lab Extraction Banner Alert if any */}
        {pendingLabReviews.length > 0 && (
          <Alert variant="warning" title="Laboratory Extraction Ready for Review">
            You have {pendingLabReviews.length} diagnostic laboratory report waiting for your confirmation.{" "}
            <Link
              href={`/lab-reports/${pendingLabReviews[0].id}`}
              className="font-bold underline ml-1 hover:text-amber-950"
            >
              Review extracted biomarkers now &rarr;
            </Link>
          </Alert>
        )}

        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Today&apos;s Adherence
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {metrics.adherencePercentage}%
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {takenCount} of {todaySlots.length} doses taken
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Prescriptions
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {medications.filter((m) => m.status === "ACTIVE").length}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">In active daily regimen</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Pill className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Pending Doses
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {metrics.pendingCount}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Remaining for today</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Diagnostic Reports
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {labReports.length}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Logged lab documents</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Today's Schedule Card */}
        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck2 className="w-5 h-5 text-teal-700" />
                Today&apos;s Medication Schedule
              </CardTitle>
              <p className="text-sm text-slate-500 mt-0.5">
                Record whether you took or skipped scheduled doses
              </p>
            </div>
            <Link href="/dose-history">
              <Button variant="ghost" size="sm" className="text-xs text-slate-600 gap-1">
                Full Dose History <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="pt-6">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400">Loading daily schedule...</div>
            ) : todaySlots.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                  <Pill className="w-6 h-6" />
                </div>
                <h4 className="text-base font-semibold text-slate-800">No Doses Scheduled for Today</h4>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  You don&apos;t have any active medications scheduled for today. Add a new prescription to start receiving reminders.
                </p>
                <Link href="/medications/new">
                  <Button variant="primary" size="sm" className="mt-2">
                    + Add Medication
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {todaySlots.map((slot) => {
                  const isTaken = slot.status === "TAKEN";
                  const isSkipped = slot.status === "SKIPPED";
                  const isPending = !isTaken && !isSkipped;

                  return (
                    <div
                      key={slot.slotId}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all ${
                        isTaken
                          ? "bg-emerald-50/60 border-emerald-200"
                          : isSkipped
                          ? "bg-amber-50/60 border-amber-200"
                          : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                      }`}
                    >
                      {/* Left: Med Details */}
                      <div className="flex items-start gap-3.5">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-xs flex-shrink-0 mt-0.5"
                          style={{ backgroundColor: slot.colorTag }}
                        >
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-slate-900">
                              {slot.medicationName}
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {slot.strength}
                            </span>
                            {isTaken && <Badge variant="success">Taken</Badge>}
                            {isSkipped && <Badge variant="warning">Skipped</Badge>}
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                              <Clock className="w-3.5 h-3.5 text-slate-400" /> {slot.scheduledTime}
                            </span>
                            <span>&bull;</span>
                            <span>{slot.dosageQuantity}</span>
                            {slot.instructions && (
                              <>
                                <span>&bull;</span>
                                <span className="text-slate-600 italic truncate max-w-xs">
                                  {slot.instructions}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Right: Quick Actions */}
                      <div className="mt-4 sm:mt-0 flex items-center gap-2 self-end sm:self-center">
                        {isPending && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSkipModalSlot(slot)}
                              className="text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                              disabled={actionLoading === slot.slotId}
                            >
                              Skip
                            </Button>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => handleTakeDose(slot)}
                              isLoading={actionLoading === slot.slotId}
                              className="text-xs gap-1.5 shadow-xs"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Mark Taken
                            </Button>
                          </>
                        )}
                        {isTaken && (
                          <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-100/80">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Recorded
                          </div>
                        )}
                        {isSkipped && (
                          <div className="text-xs font-semibold text-amber-800 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100/80">
                            <XCircle className="w-4 h-4 text-amber-600" /> Skipped
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Links Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="hover:border-teal-300 transition-all">
            <CardContent className="pt-5 flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-600" /> Upload Diagnostic Lab Report
                </h4>
                <p className="text-xs text-slate-500">
                  Upload PDF or image test sheets for optical text extraction and human review.
                </p>
              </div>
              <Link href="/lab-reports/upload">
                <Button variant="outline" size="sm">
                  Upload Lab
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover:border-teal-300 transition-all">
            <CardContent className="pt-5 flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" /> Share with Caregivers
                </h4>
                <p className="text-xs text-slate-500">
                  Grant scoped, revocable read-only access to family members or nurses.
                </p>
              </div>
              <Link href="/caregivers">
                <Button variant="outline" size="sm">
                  Manage Access
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Skip Dose Modal */}
      <Modal
        isOpen={!!skipModalSlot}
        onClose={() => setSkipModalSlot(null)}
        title="Record Skipped Dose"
        description={`Record reason for skipping ${skipModalSlot?.medicationName} scheduled for ${skipModalSlot?.scheduledTime}`}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              Reason for skipping (Optional)
            </label>
            <select
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none min-h-[44px]"
            >
              <option value="FORGOT">Forgot to take in time</option>
              <option value="FASTING">Fasting for medical/lab test</option>
              <option value="SIDE_EFFECTS">Experiencing side effects</option>
              <option value="OUT_OF_MEDICATION">Prescription out of stock</option>
              <option value="DOCTOR_ADVISED">Advised by physician to hold dose</option>
              <option value="OTHER">Other reason</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              Personal Note (Optional)
            </label>
            <textarea
              value={skipNote}
              onChange={(e) => setSkipNote(e.target.value)}
              placeholder="e.g. Discussed with doctor at 2pm visit"
              rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={() => setSkipModalSlot(null)}>
              Cancel
            </Button>
            <Button
              variant="warning"
              size="sm"
              onClick={handleConfirmSkip}
              isLoading={actionLoading === skipModalSlot?.slotId}
            >
              Confirm Skip
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
