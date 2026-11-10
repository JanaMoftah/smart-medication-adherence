"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, Calendar, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { LabReport } from "@/types";
import { getLabReports } from "@/features/laboratory/actions";
import { useLanguage } from "@/lib/i18n/language-context";

export default function LabReportsPage() {
  const { profile } = useAuth();
  const { t, isRTL } = useLanguage();
  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.uid) {
      loadReports(profile.uid);
    }
  }, [profile]);

  const loadReports = async (uid: string) => {
    setLoading(true);
    try {
      const data = await getLabReports(uid);
      setReports(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              {t("labReports.title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t("labReports.subtitle")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Link href="/lab-results/trends" className="w-full sm:w-auto">
              <Button variant="outline" size="sm" className="w-full sm:w-auto min-h-[44px]">
                {isRTL ? "عرض الرسوم البيانية للمؤشرات ←" : "View Biomarker Trends →"}
              </Button>
            </Link>
            <Link href="/lab-reports/upload" className="w-full sm:w-auto">
              <Button variant="primary" size="sm" className="gap-2 font-semibold shadow-apple w-full sm:w-auto min-h-[44px]">
                <Upload className="w-4 h-4 flex-shrink-0" /> {t("labReports.uploadButton")}
              </Button>
            </Link>
          </div>
        </div>

        <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card p-0 overflow-hidden">
          <CardContent className="p-0">
            {loading ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">{t("common.loading")}</div>
            ) : reports.length === 0 ? (
              <div className="p-8 sm:p-12 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isRTL ? "لم يتم رفع أي تقارير مخبرية بعد" : "No Laboratory Reports Uploaded"}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed px-4">
                  {isRTL
                    ? "ارفع مستند تحليل مخبري بصيغة PDF لاستخراج مؤشراتك الحيوية ومتابعتها بمرور الوقت."
                    : "Upload a PDF laboratory panel from Quest Diagnostics, LabCorp, or your clinic to extract and visualize your biomarkers over time."}
                </p>
                <Link href="/lab-reports/upload" className="inline-block pt-2">
                  <Button variant="primary" size="md">
                    {t("labReports.uploadButton")}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reports.map((report) => {
                  const isVerified = report.status === "VERIFIED";
                  const isExtracted = report.status === "EXTRACTED";

                  return (
                    <div
                      key={report.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base break-words">
                              {report.fileName}
                            </span>
                            <Badge
                              variant={
                                isVerified
                                  ? "success"
                                  : isExtracted
                                  ? "warning"
                                  : "default"
                              }
                              className="flex-shrink-0"
                            >
                              {isVerified
                                ? (isRTL ? "تم الاعتماد" : "VERIFIED")
                                : isExtracted
                                ? (isRTL ? "بانتظار المراجعة" : "EXTRACTED")
                                : report.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2 sm:gap-3">
                            {report.labFacility && (
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {report.labFacility}
                              </span>
                            )}
                            {report.collectionDate && (
                              <>
                                <span>&bull;</span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  {isRTL ? `أُخذت: ${report.collectionDate}` : `Collected: ${report.collectionDate}`}
                                </span>
                              </>
                            )}
                            <span>&bull;</span>
                            <span>{Math.round(report.fileSize / 1024)} KB</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-stretch sm:self-center justify-end sm:justify-start">
                        <Link href={`/lab-reports/${report.id}`} className="w-full sm:w-auto">
                          <Button
                            variant={isExtracted ? "primary" : "outline"}
                            size="sm"
                            className="text-xs gap-1.5 w-full sm:w-auto min-h-[44px]"
                          >
                            {isExtracted ? (
                              <>
                                {isRTL ? "مراجعة وتأكيد" : "Review & Verify"}{" "}
                                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                              </>
                            ) : (
                              isRTL ? "عرض التفاصيل" : "View Details"
                            )}
                          </Button>
                        </Link>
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
