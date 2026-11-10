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
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
            {t("doseHistory.title")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
            {t("doseHistory.subtitle")}
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">{t("common.filter")}:</span>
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
                className={`px-3 py-2 rounded-xl font-medium transition-all active:scale-95 min-h-[38px] ${
                  filter === status
                    ? "bg-teal-700 text-white shadow-apple font-semibold dark:bg-teal-600"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card p-0 overflow-hidden">
          <CardContent className="p-0">
            {loading ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">{t("common.loading")}</div>
            ) : filteredLogs.length === 0 ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm px-4">{t("doseHistory.noLogs")}</div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((log) => {
                  const isTaken = log.status === "TAKEN";
                  const isSkipped = log.status === "SKIPPED";
                  const medDisplayName = translateMedicationName(log.medicationName, language);

                  return (
                    <div
                      key={log.id}
                      className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="mt-1 flex-shrink-0">
                          {isTaken ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          ) : isSkipped ? (
                            <XCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base break-words">
                              {medDisplayName}
                            </span>
                            <Badge variant={isTaken ? "success" : isSkipped ? "warning" : "danger"} className="flex-shrink-0">
                              {isTaken ? t("dashboard.taken") : isSkipped ? t("dashboard.skipped") : t("dashboard.missed")}
                            </Badge>
                            {log.skipReason && (
                              <span className="text-xs px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-medium flex-shrink-0">
                                {isRTL ? "السبب:" : "Reason:"} {log.skipReason}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {isRTL ? `الموعد: ${log.scheduledDate} في ${log.scheduledTime}` : `Scheduled: ${log.scheduledDate} at ${log.scheduledTime}`}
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
                            <p className="text-xs text-slate-600 dark:text-slate-300 italic mt-1 bg-slate-50 dark:bg-slate-800 p-2 rounded-lg border border-slate-100 dark:border-slate-700 break-words max-w-lg">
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
