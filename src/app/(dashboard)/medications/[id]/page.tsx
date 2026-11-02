"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import {
  Pill,
  Clock,
  Calendar,
  User,
  FileText,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Archive,
  Edit,
  History,
} from "lucide-react";
import { Medication, MedicationSchedule, DoseLog } from "@/types";
import { getMedications, getSchedules, updateMedicationStatus } from "@/features/medications/actions";
import { getDoseLogs } from "@/features/dose-logs/actions";

export default function MedicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  const medicationId = params.id as string;

  const [medication, setMedication] = useState<Medication | null>(null);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.uid && medicationId) {
      loadMedicationData(profile.uid, medicationId);
    }
  }, [profile, medicationId]);

  const loadMedicationData = async (uid: string, medId: string) => {
    setLoading(true);
    try {
      const [allMeds, allScheds, allLogs] = await Promise.all([
        getMedications(uid),
        getSchedules(uid),
        getDoseLogs(uid, 50),
      ]);
      const found = allMeds.find((m) => m.id === medId) || null;
      setMedication(found);
      setSchedules(allScheds.filter((s) => s.medicationId === medId));
      setDoseLogs(allLogs.filter((l) => l.medicationId === medId));
    } finally {
      setLoading(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!profile?.uid || !medication) return;
    const newStatus = medication.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    await updateMedicationStatus(profile.uid, medication.id, newStatus);
    await loadMedicationData(profile.uid, medication.id);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center text-slate-400">Loading prescription profile...</div>
      </DashboardLayout>
    );
  }

  if (!medication) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center space-y-4">
          <p className="text-slate-600">Medication not found or may have been deleted.</p>
          <Link href="/medications">
            <Button variant="outline">Back to Medications</Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const takenCount = doseLogs.filter((l) => l.status === "TAKEN").length;
  const skippedCount = doseLogs.filter((l) => l.status === "SKIPPED").length;

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/medications"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Medications
          </Link>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleArchive}
              className="text-xs gap-1.5"
            >
              <Archive className="w-3.5 h-3.5" />
              {medication.status === "ACTIVE" ? "Archive Prescription" : "Re-Activate"}
            </Button>
            <Link href={`/medications/new?edit=${medication.id}`}>
              <Button variant="primary" size="sm" className="text-xs gap-1.5">
                <Edit className="w-3.5 h-3.5" /> Edit Details
              </Button>
            </Link>
          </div>
        </div>

        {/* Prescription Header Card */}
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="pt-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-sm flex-shrink-0"
                  style={{ backgroundColor: medication.colorTag || "#0f766e" }}
                >
                  <Pill className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                      {medication.name}
                    </h1>
                    <Badge variant={medication.status === "ACTIVE" ? "success" : "default"}>
                      {medication.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5">
                    {medication.strength} &bull; {medication.form}
                  </p>
                </div>
              </div>

              {/* Adherence Mini Badge */}
              <div className="bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200 text-right self-start sm:self-auto">
                <span className="text-xs text-slate-500 block font-medium">Logged Doses</span>
                <span className="text-lg font-bold text-slate-900">
                  {takenCount} Taken &bull; {skippedCount} Skipped
                </span>
              </div>
            </div>

            {/* Prescribed Instructions Callout */}
            {medication.instructions && (
              <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-200 text-sm text-teal-950 leading-relaxed">
                <span className="font-bold block mb-0.5 text-teal-900">
                  Prescription Usage Instructions:
                </span>
                {medication.instructions}
              </div>
            )}

            {/* Clinical Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 font-medium block">Prescribed By</span>
                <span className="font-semibold text-slate-800 text-sm mt-0.5 block">
                  {medication.prescribedBy || "Not recorded"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block">Rx Number</span>
                <span className="font-semibold text-slate-800 text-sm mt-0.5 block">
                  {medication.rxNumber || "Not recorded"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block">Start Date</span>
                <span className="font-semibold text-slate-800 text-sm mt-0.5 block">
                  {medication.startDate}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block">End Date</span>
                <span className="font-semibold text-slate-800 text-sm mt-0.5 block">
                  {medication.endDate || "Ongoing"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Schedule & Timing Configuration */}
        <Card className="border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-3">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600" />
              Active Regimen &amp; Reminder Cadence
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            {schedules.length === 0 ? (
              <p className="text-sm text-slate-500 italic">
                No scheduled recurring times configured (PRN / As-needed usage).
              </p>
            ) : (
              <div className="space-y-3">
                {schedules.map((sched) => (
                  <div
                    key={sched.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Frequency: {sched.frequencyType}
                      </span>
                      <span className="text-xs text-slate-500 block mt-0.5">
                        Dose Quantity: {sched.dosageQuantity} &bull; Timezone: {sched.timeZone || "UTC"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">Scheduled Times:</span>
                      {sched.doseTimes.map((time) => (
                        <span
                          key={time}
                          className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-semibold text-teal-800 text-xs shadow-xs"
                        >
                          {time}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Medication Specific Adherence History */}
        <Card className="border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-3">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-teal-600" />
              Recent Adherence History for {medication.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {doseLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No doses recorded for this medication yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {doseLogs.slice(0, 10).map((log) => (
                  <div
                    key={log.id}
                    className="p-4 flex items-center justify-between text-sm hover:bg-slate-50/50"
                  >
                    <div className="flex items-center gap-3">
                      {log.status === "TAKEN" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-amber-600" />
                      )}
                      <div>
                        <span className="font-semibold text-slate-900">
                          {log.scheduledDate} at {log.scheduledTime}
                        </span>
                        {log.skipReason && (
                          <span className="ml-2 text-xs px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                            Reason: {log.skipReason}
                          </span>
                        )}
                        {log.notes && (
                          <p className="text-xs text-slate-500 italic mt-0.5">{log.notes}</p>
                        )}
                      </div>
                    </div>

                    <Badge variant={log.status === "TAKEN" ? "success" : "warning"}>
                      {log.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
