"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MetricCard } from "@/components/ui/metric-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveDataList } from "@/components/ui/responsive-data-list";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";
import {
  History,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Download,
  Sparkles,
} from "lucide-react";
import { DoseLog } from "@/types";
import { getDoseLogsPage } from "@/features/dose-logs/actions";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName } from "@/lib/i18n/translations";

export default function DoseHistoryPage() {
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope, activePatientName } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [filter, setFilter] = useState<"ALL" | "TAKEN" | "SKIPPED" | "MISSED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastDoc, setLastDoc] = useState<unknown | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [adherenceAnalysis, setAdherenceAnalysis] = useState<{
    overallAdherenceRate: number;
    totalLogsAnalyzed: number;
    averageConfirmationLatencyMinutes: number;
    timeOfDayBreakdown: {
      morning: { taken: number; total: number; rate: number };
      afternoon: { taken: number; total: number; rate: number };
      evening: { taken: number; total: number; rate: number };
      night: { taken: number; total: number; rate: number };
    };
    weekendVsWeekday: {
      weekdayRate: number;
      weekendRate: number;
      difference: number;
      isWeekendDropoffSignificant: boolean;
    };
    behavioralSummary: string;
    coachingTips: string[];
    disclaimer: string;
  } | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (targetUid && (!isCaregiverView || hasScope("VIEW_DOSE_LOGS"))) {
      loadLogs(targetUid);
    } else {
      setDoseLogs([]);
      setLastDoc(null);
      setHasMore(false);
      setLoading(false);
    }
  }, [targetUid, isCaregiverView, hasScope]);

  const loadLogs = async (uid: string) => {
    setLoading(true);
    try {
      const page = await getDoseLogsPage(uid, 25);
      setDoseLogs(page.logs);
      setLastDoc(page.lastDoc);
      setHasMore(page.hasMore);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!targetUid || (!hasScope("VIEW_DOSE_LOGS") && isCaregiverView)) {
      setAdherenceAnalysis(null);
      return;
    }
    let active = true;
    const fetchInsights = async () => {
      setAnalysisLoading(true);
      try {
        const headers = await getClientAuthHeaders();
        const res = await fetch(
          `/api/ai/adherence-insights?patientId=${encodeURIComponent(targetUid)}&lang=${language}`,
          { headers }
        );
        if (res.ok && active) {
          const data = await res.json();
          setAdherenceAnalysis(data.analysis || null);
        }
      } catch {
        if (active) setAdherenceAnalysis(null);
      } finally {
        if (active) setAnalysisLoading(false);
      }
    };
    fetchInsights();
    return () => {
      active = false;
    };
  }, [targetUid, isCaregiverView, hasScope, language, doseLogs.length]);

  const handleLoadMore = async () => {
    if (!targetUid || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getDoseLogsPage(targetUid, 25, lastDoc);
      setDoseLogs((prev) => [...prev, ...page.logs]);
      setLastDoc(page.lastDoc);
      setHasMore(page.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const counts = useMemo(
    () => ({
      ALL: doseLogs.length,
      TAKEN: doseLogs.filter((l) => l.status === "TAKEN").length,
      SKIPPED: doseLogs.filter((l) => l.status === "SKIPPED").length,
      MISSED: doseLogs.filter((l) => l.status === "MISSED").length,
    }),
    [doseLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doseLogs.filter((l) => {
      const statusOk = filter === "ALL" || l.status === filter;
      const queryOk =
        !q ||
        l.medicationName.toLowerCase().includes(q) ||
        l.scheduledDate.includes(q) ||
        (l.notes || "").toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [doseLogs, filter, searchQuery]);

  const formatRecordedTime = (log: DoseLog) => {
    const raw = log.actualTakenAt || log.loggedAt;
    if (!raw) return "—";
    try {
      return new Date(raw).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return raw;
    }
  };

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return;
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Medication", "Date", "ScheduledTime", "Status", "ActualTakenAt", "SkipReason", "Notes"].join(","),
      ...filteredLogs.map((l) =>
        [
          esc(l.medicationName),
          esc(l.scheduledDate),
          esc(l.scheduledTime),
          esc(l.status),
          esc(l.actualTakenAt || l.loggedAt || ""),
          esc(l.skipReason || ""),
          esc(l.notes || ""),
        ].join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartmed-dose-history-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
              {t("doseHistory.title")}
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {t("doseHistory.subtitle")}
            </p>
          </div>
          {filteredLogs.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="gap-2 self-start sm:self-auto no-print"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{isRTL ? "تصدير CSV" : "Export CSV"}</span>
            </Button>
          )}
        </div>

        {!hasScope("VIEW_DOSE_LOGS") && isCaregiverView && (
          <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
            {isRTL
              ? `ليست لديك صلاحية عرض سجل الجرعات للمريض ${activePatientName}.`
              : `You do not have VIEW_DOSE_LOGS permission for ${activePatientName}.`}
          </Alert>
        )}

        {/* Summary Metrics */}
        {!loading && doseLogs.length > 0 && (
          <div className="grid grid-cols-1 xs:grid-cols-3 gap-3">
            <MetricCard
              compact
              title={isRTL ? "إجمالي السجلات" : "Total Recorded"}
              value={counts.ALL}
              tone="accent"
            />
            <MetricCard
              compact
              title={t("doseHistory.filterTaken")}
              value={counts.TAKEN}
              tone="success"
            />
            <MetricCard
              compact
              title={isRTL ? "تخطي / فائتة" : "Skipped & Missed"}
              value={counts.SKIPPED + counts.MISSED}
              tone="warning"
            />
          </div>
        )}

        {/* AI Adherence Behavioral Coaching Card */}
        {adherenceAnalysis && (
          <Card className="border border-accent-primary/30 bg-accent-primary/5 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-accent-primary/10 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-bold text-label-primary">
                  {isRTL ? "تحليل سلوك الالتزام والمساعد الذكي (Gemini 3.5 Flash)" : "AI Adherence Pattern Coaching (Gemini 3.5 Flash)"}
                </h2>
              </div>
              <Badge variant={adherenceAnalysis.overallAdherenceRate >= 80 ? "success" : "warning"}>
                {isRTL ? "معدل الالتزام:" : "Adherence:"} {adherenceAnalysis.overallAdherenceRate}%
              </Badge>
            </div>

            <p className="text-sm text-label-primary leading-relaxed">
              {adherenceAnalysis.behavioralSummary}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="bg-surface-card p-2 rounded border border-hairline">
                <div className="text-[11px] text-label-secondary">{isRTL ? "الصباح" : "Morning"}</div>
                <div className="text-sm font-bold text-label-primary">{adherenceAnalysis.timeOfDayBreakdown.morning.rate}%</div>
              </div>
              <div className="bg-surface-card p-2 rounded border border-hairline">
                <div className="text-[11px] text-label-secondary">{isRTL ? "الظهيرة" : "Afternoon"}</div>
                <div className="text-sm font-bold text-label-primary">{adherenceAnalysis.timeOfDayBreakdown.afternoon.rate}%</div>
              </div>
              <div className="bg-surface-card p-2 rounded border border-hairline">
                <div className="text-[11px] text-label-secondary">{isRTL ? "المساء" : "Evening"}</div>
                <div className="text-sm font-bold text-label-primary">{adherenceAnalysis.timeOfDayBreakdown.evening.rate}%</div>
              </div>
              <div className="bg-surface-card p-2 rounded border border-hairline">
                <div className="text-[11px] text-label-secondary">{isRTL ? "الليل" : "Night"}</div>
                <div className="text-sm font-bold text-label-primary">{adherenceAnalysis.timeOfDayBreakdown.night.rate}%</div>
              </div>
            </div>

            {adherenceAnalysis.weekendVsWeekday.isWeekendDropoffSignificant && (
              <div className="rounded bg-clinical-warning/10 p-2.5 text-xs text-clinical-warning border border-clinical-warning/20">
                {isRTL
                  ? `تنبيه نمط: ينخفض الالتزام في عطلة نهاية الأسبوع بمقدار ${adherenceAnalysis.weekendVsWeekday.difference}%.`
                  : `Pattern Notice: Weekend adherence drops by ${adherenceAnalysis.weekendVsWeekday.difference}% compared to weekdays.`}
              </div>
            )}

            {adherenceAnalysis.coachingTips && adherenceAnalysis.coachingTips.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-xs font-semibold text-label-secondary">
                  {isRTL ? "إرشادات لتحسين الانتظام:" : "Coaching Tips for Regularity:"}
                </span>
                <ul className="list-disc list-inside space-y-1 text-xs text-label-secondary">
                  {adherenceAnalysis.coachingTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-2 border-t border-hairline/50 text-[11px] text-label-tertiary">
              {adherenceAnalysis.disclaimer}
            </div>
          </Card>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-surface-card p-3 sm:p-4 rounded-lg border border-hairline shadow-card">
          <div className="w-full lg:w-72">
            <Input
              srOnlyLabel={isRTL ? "بحث في سجل الجرعات" : "Search dose history"}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRTL ? "ابحث باسم الدواء أو التاريخ (YYYY-MM-DD)..." : "Filter by drug name or date..."}
              leadingIcon={<Search className="w-4 h-4" aria-hidden="true" />}
            />
          </div>
          <div className="overflow-x-auto">
            <TabsList className="w-full sm:w-auto">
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
                  <TabsTrigger
                    key={status}
                    active={filter === status}
                    onClick={() => setFilter(status)}
                    count={counts[status]}
                    className="flex-1 sm:flex-none text-xs"
                  >
                    {label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>
        </div>

        {/* Logs Data Table (Desktop) / Stacked Cards (Mobile) */}
        {loading ? (
          <SkeletonList count={5} />
        ) : (
          <>
          <ResponsiveDataList<DoseLog>
            items={filteredLogs}
            keyExtractor={(log) => log.id}
            emptyState={
              <Card>
                <EmptyState icon={History} title={t("doseHistory.noLogs")} />
              </Card>
            }
            renderTable={() => (
              <Card className="p-0 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("medications.name")}</TableHead>
                      <TableHead>{isRTL ? "الموعد المجدول" : "Scheduled"}</TableHead>
                      <TableHead>{isRTL ? "وقت التسجيل الفعلي" : "Recorded Time"}</TableHead>
                      <TableHead>{isRTL ? "ملاحظات / سبب" : "Reason / Note"}</TableHead>
                      <TableHead>{t("common.status")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map((log) => {
                      const isTaken = log.status === "TAKEN";
                      const isSkipped = log.status === "SKIPPED";
                      return (
                        <TableRow key={log.id}>
                          <TableCell className="font-bold text-label-primary">
                            {translateMedicationName(log.medicationName, language)}
                          </TableCell>
                          <TableCell className="tabular-numbers text-label-secondary">
                            <bdi dir="ltr">{log.scheduledDate}</bdi> &bull; <bdi dir="ltr">{log.scheduledTime}</bdi>
                          </TableCell>
                          <TableCell className="tabular-numbers text-label-secondary">
                            <bdi dir="ltr">{formatRecordedTime(log)}</bdi>
                          </TableCell>
                          <TableCell className="text-label-secondary text-xs max-w-[240px]">
                            {log.skipReason ? `${log.skipReason}${log.notes ? ` — ${log.notes}` : ""}` : log.notes || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={isTaken ? "success" : isSkipped ? "warning" : "danger"}>
                              {isTaken
                                ? t("dashboard.taken")
                                : isSkipped
                                ? t("dashboard.skipped")
                                : t("dashboard.missed")}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            )}
            renderMobileCard={(log) => {
              const isTaken = log.status === "TAKEN";
              const isSkipped = log.status === "SKIPPED";
              return (
                <Card className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {isTaken ? (
                        <CheckCircle2 className="w-5 h-5 text-clinical-success flex-shrink-0" aria-hidden="true" />
                      ) : isSkipped ? (
                        <XCircle className="w-5 h-5 text-clinical-warning flex-shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-clinical-danger flex-shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-bold text-label-primary text-sm break-words">
                        {translateMedicationName(log.medicationName, language)}
                      </span>
                    </div>
                    <Badge variant={isTaken ? "success" : isSkipped ? "warning" : "danger"} className="flex-shrink-0">
                      {isTaken ? t("dashboard.taken") : isSkipped ? t("dashboard.skipped") : t("dashboard.missed")}
                    </Badge>
                  </div>

                  <div className="text-xs text-label-secondary flex flex-wrap items-center gap-2 tabular-numbers">
                    <span>
                      {isRTL ? "الموعد:" : "Scheduled:"} <bdi dir="ltr">{log.scheduledDate} {log.scheduledTime}</bdi>
                    </span>
                    <span>&bull;</span>
                    <span>
                      {isRTL ? "سُجلت:" : "Recorded:"} <bdi dir="ltr">{formatRecordedTime(log)}</bdi>
                    </span>
                  </div>

                  {(log.skipReason || log.notes) && (
                    <div className="p-2.5 rounded-md bg-surface-elevated border border-hairline text-xs text-label-secondary">
                      {log.skipReason && (
                        <span className="font-semibold text-label-primary me-1.5">
                          [{log.skipReason}]
                        </span>
                      )}
                      {log.notes}
                    </div>
                  )}
                </Card>
              );
            }}
          />
          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" size="sm" onClick={handleLoadMore} isLoading={loadingMore}>
                {isRTL ? "عرض المزيد" : "Load More"}
              </Button>
            </div>
          )}
        </>
        )}
      </div>
    </DashboardLayout>
  );
}
