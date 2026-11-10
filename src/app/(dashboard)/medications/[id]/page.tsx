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
          <p className="text-slate-600 dark:text-slate-400">Medication not found or may have been deleted.</p>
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
      <div className="max-w-4xl mx-auto space-y-6 w-full min-w-0">
        {/* Navigation Breadcrumb & Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            href="/medications"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to Medications
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleArchive}
              className="text-xs gap-1.5 flex-1 sm:flex-none min-h-[44px]"
            >
              <Archive className="w-3.5 h-3.5" />
              {medication.status === "ACTIVE" ? "Archive Prescription" : "Re-Activate"}
            </Button>
            <Link href={`/medications/new?edit=${medication.id}`} className="flex-1 sm:flex-none">
              <Button variant="primary" size="sm" className="text-xs gap-1.5 w-full sm:w-auto min-h-[44px]">
                <Edit className="w-3.5 h-3.5" /> Edit Details
              </Button>
            </Link>
          </div>
        </div>

        {/* Prescription Header Card */}
        <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card">
          <CardContent className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-apple flex-shrink-0"
                  style={{ backgroundColor: medication.colorTag || "#0f766e" }}
                >
                  <Pill className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
                      {medication.name}
                    </h1>
                    <Badge variant={medication.status === "ACTIVE" ? "success" : "default"} className="flex-shrink-0">
                      {medication.status}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                    {medication.strength} &bull; {medication.form}
                  </p>
                </div>
              </div>

              {/* Adherence Mini Badge */}
              <div className="bg-slate-50 dark:bg-slate-800/60 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-left sm:text-right self-stretch sm:self-auto min-w-0">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Logged Doses</span>
                <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {takenCount} Taken &bull; {skippedCount} Skipped
                </span>
              </div>
            </div>

            {/* Prescribed Instructions Callout */}
            {medication.instructions && (
              <div className="p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800 text-xs sm:text-sm text-teal-950 dark:text-teal-200 leading-relaxed break-words">
                <span className="font-bold block mb-0.5 text-teal-900 dark:text-teal-300">
                  Prescription Usage Instructions:
                </span>
                {medication.instructions}
              </div>
            )}

            {/* Clinical Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="min-w-0">
                <span className="text-slate-400 dark:text-slate-500 font-medium block">Prescribed By</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm mt-0.5 block truncate">
                  {medication.prescribedBy || "Not recorded"}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 dark:text-slate-500 font-medium block">Rx Number</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm mt-0.5 block truncate">
                  {medication.rxNumber || "Not recorded"}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 dark:text-slate-500 font-medium block">Start Date</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm mt-0.5 block truncate">
                  {medication.startDate}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 dark:text-slate-500 font-medium block">End Date</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm mt-0.5 block truncate">
                  {medication.endDate || "Ongoing"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Schedule & Timing Configuration */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Configured Dosing Schedules
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {schedules.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic">No schedules linked to this medication.</p>
            ) : (
              <div className="space-y-3">
                {schedules.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {s.frequencyType} Cadence ({s.dosageQuantity})
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 text-xs mt-0.5 block">
                        Dose Times: {s.doseTimes.join(", ")} &bull; Timezone: {s.timeZone || "UTC"}
                      </span>
                    </div>
                    <Badge variant={s.active ? "success" : "default"} className="self-start sm:self-auto">
                      {s.active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Adherence History for this Medication */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Recorded Dose Audit Trail
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {doseLogs.length === 0 ? (
              <p className="p-6 text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-center italic">
                No doses have been recorded for this prescription yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {doseLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-2.5">
                      {log.status === "TAKEN" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {log.scheduledDate} at {log.scheduledTime}
                        </span>
                        {log.skipReason && (
                          <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                            (Skipped: {log.skipReason})
                          </span>
                        )}
                      </div>
                    </div>
                    <Badge variant={log.status === "TAKEN" ? "success" : "warning"} className="self-start sm:self-auto">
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
