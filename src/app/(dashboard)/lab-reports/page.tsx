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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t("labReports.title")}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t("labReports.subtitle")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/lab-results/trends">
              <Button variant="outline" size="sm">
                {isRTL ? "عرض الرسوم البيانية للمؤشرات ←" : "View Biomarker Trends →"}
              </Button>
            </Link>
            <Link href="/lab-reports/upload">
              <Button variant="primary" size="sm" className="gap-2 font-semibold">
                <Upload className="w-4 h-4" /> {t("labReports.uploadButton")}
              </Button>
            </Link>
          </div>
        </div>

        <Card className="border-slate-200">
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 text-center text-slate-400">{t("common.loading")}</div>
            ) : reports.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-800">
                  {isRTL ? "لم يتم رفع أي تقارير مخبرية بعد" : "No Laboratory Reports Uploaded"}
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  {isRTL
                    ? "ارفع مستند تحليل مخبري بصيغة PDF لاستخراج مؤشراتك الحيوية ومتابعتها بمرور الوقت."
                    : "Upload a PDF laboratory panel from Quest Diagnostics, LabCorp, or your clinic to extract and visualize your biomarkers over time."}
                </p>
                <Link href="/lab-reports/upload">
                  <Button variant="primary" size="sm" className="mt-2">
                    {t("labReports.uploadButton")}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {reports.map((report) => {
                  const isVerified = report.status === "VERIFIED";
                  const isExtracted = report.status === "EXTRACTED";

                  return (
                    <div
                      key={report.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-base">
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
                            >
                              {isVerified
                                ? (isRTL ? "تم الاعتماد" : "VERIFIED")
                                : isExtracted
                                ? (isRTL ? "بانتظار المراجعة" : "EXTRACTED")
                                : report.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                            {report.labFacility && (
                              <span className="font-medium text-slate-700">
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

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <Link href={`/lab-reports/${report.id}`}>
                          <Button
                            variant={isExtracted ? "primary" : "outline"}
                            size="sm"
                            className="text-xs gap-1.5"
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
