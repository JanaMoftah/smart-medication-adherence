"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { History, CheckCircle2, XCircle, Clock, AlertCircle } from "lucide-react";
import { DoseLog } from "@/types";
import { getDoseLogs } from "@/features/dose-logs/actions";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName } from "@/lib/i18n/translations";

export default function DoseHistoryPage() {
  const { profile } = useAuth();
  const { t, language, isRTL } = useLanguage();
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [filter, setFilter] = useState<"ALL" | "TAKEN" | "SKIPPED" | "MISSED">("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.uid) {
      loadLogs(profile.uid);
    }
  }, [profile]);

  const loadLogs = async (uid: string) => {
    setLoading(true);
    try {
      const logs = await getDoseLogs(uid, 100);
      setDoseLogs(logs);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = doseLogs.filter((l) => {
    if (filter === "ALL") return true;
    return l.status === filter;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t("doseHistory.title")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t("doseHistory.subtitle")}
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">{t("common.filter")}:</span>
          {(["ALL", "TAKEN", "SKIPPED", "MISSED"] as const).map((status) => {
            const label =
              status === "ALL"
                ? t("doseHistory.filterAll")
                : status === "TAKEN"
                ? t("doseHistory.filterTaken")
                : status === "SKIPPED"
                ? t("doseHistory.filterSkipped")
                : t("doseHistory.filterMissed");

            return (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  filter === status
                    ? "bg-teal-700 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <Card className="border-slate-200">
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 text-center text-slate-400">{t("common.loading")}</div>
            ) : filteredLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-400">{t("doseHistory.noLogs")}</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const isTaken = log.status === "TAKEN";
                  const isSkipped = log.status === "SKIPPED";
                  const medDisplayName = translateMedicationName(log.medicationName, language);

                  return (
                    <div
                      key={log.id}
                      className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          {isTaken ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : isSkipped ? (
                            <XCircle className="w-5 h-5 text-amber-600" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-rose-600" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-base">
                              {medDisplayName}
                            </span>
                            <Badge variant={isTaken ? "success" : isSkipped ? "warning" : "danger"}>
                              {isTaken ? t("dashboard.taken") : isSkipped ? t("dashboard.skipped") : t("dashboard.missed")}
                            </Badge>
                            {log.skipReason && (
                              <span className="text-xs px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-medium">
                                {isRTL ? "السبب:" : "Reason:"} {log.skipReason}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                            <span className="font-medium text-slate-700">
                              {isRTL ? `الموعد المجدول: ${log.scheduledDate} في ${log.scheduledTime}` : `Scheduled Date: ${log.scheduledDate} at ${log.scheduledTime}`}
                            </span>
                            {log.actualTakenAt && (
                              <>
                                <span>&bull;</span>
                                <span>
                                  {isRTL
                                    ? `سُجلت في ${new Date(log.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                    : `Recorded at ${new Date(log.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                                </span>
                              </>
                            )}
                          </p>
                          {log.notes && (
                            <p className="text-xs text-slate-600 italic mt-1 bg-slate-50 p-1.5 rounded-md border border-slate-100 inline-block">
                              {isRTL ? "ملاحظة:" : "Note:"} {log.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
