"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { LineChart as LineChartIcon, ArrowLeft, Upload, TrendingDown, Info } from "lucide-react";
import { LabResult } from "@/types";
import { getConfirmedLabResults } from "@/features/laboratory/actions";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateBiomarkerName } from "@/lib/i18n/translations";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
} from "recharts";

export default function LabTrendsPage() {
  const { profile } = useAuth();
  const { t, language, isRTL } = useLanguage();
  const [results, setResults] = useState<LabResult[]>([]);
  const [selectedBiomarker, setSelectedBiomarker] = useState<string>("Hemoglobin A1c");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.uid) {
      loadResults(profile.uid);
    }
  }, [profile]);

  const loadResults = async (uid: string) => {
    setLoading(true);
    try {
      const data = await getConfirmedLabResults(uid);
      setResults(data);

      // Default to first available biomarker if HbA1c is absent
      if (data.length > 0) {
        const uniqueNames = Array.from(new Set(data.map((r) => r.testName)));
        if (!uniqueNames.includes("Hemoglobin A1c")) {
          setSelectedBiomarker(uniqueNames[0]);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const availableBiomarkers = Array.from(new Set(results.map((r) => r.testName)));
  const currentBiomarkerResults = results
    .filter((r) => r.testName === selectedBiomarker)
    .sort((a, b) => a.collectionDate.localeCompare(b.collectionDate));

  // Check for unit mismatch
  const unitsInUse = Array.from(new Set(currentBiomarkerResults.map((r) => r.unit)));
  const hasUnitMismatch = unitsInUse.length > 1;

  // Chart data formatting
  const chartData = currentBiomarkerResults.map((r) => ({
    date: r.collectionDate,
    value: r.numericValue,
    unit: r.unit,
    refLow: r.referenceLow,
    refHigh: r.referenceHigh,
    isOutOfRange: r.isOutOfRange,
  }));

  const activeRefLow = currentBiomarkerResults[0]?.referenceLow ?? null;
  const activeRefHigh = currentBiomarkerResults[0]?.referenceHigh ?? null;
  const activeUnit = currentBiomarkerResults[0]?.unit || "";

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              {t("labTrends.title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t("labTrends.subtitle")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Link href="/lab-reports/upload" className="w-full sm:w-auto">
              <Button variant="primary" size="sm" className="gap-2 font-semibold shadow-apple w-full sm:w-auto min-h-[44px]">
                <Upload className="w-4 h-4 flex-shrink-0" /> {t("labReports.uploadButton")}
              </Button>
            </Link>
          </div>
        </div>

        {hasUnitMismatch && (
          <Alert variant="warning" title={isRTL ? "تم رصد اختلاف في وحدات القياس" : "Differing Measurement Units Detected"}>
            {isRTL
              ? `تحتوي سجلات هذا المؤشر على وحدات قياس مختلفة (${unitsInUse.join(", ")}). المقارنة الرقمية المباشرة قد لا تكون دقيقة.`
              : `Records for this biomarker contain differing units (${unitsInUse.join(", ")}). Direct numerical comparison may be misleading.`}
          </Alert>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">{t("common.loading")}</div>
        ) : results.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 sm:p-12 text-center space-y-3 shadow-apple-card">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <LineChartIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isRTL ? "لا توجد نتائج مخبرية معتمدة" : "No Confirmed Lab Results"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed px-4">
              {isRTL
                ? "ارفع تقريراً مخبرياً وأكّد النتائج المستخرجة لرسم وتتبع مؤشراتك الصحية عبر الزمن."
                : "Upload a lab report and confirm the extracted values to visualize your historical health trajectories."}
            </p>
            <Link href="/lab-reports/upload" className="inline-block pt-2">
              <Button variant="primary" size="md">
                {t("labReports.uploadButton")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Biomarker Selector Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none w-full">
              {availableBiomarkers.map((name) => (
                <button
                  key={name}
                  onClick={() => setSelectedBiomarker(name)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] flex-shrink-0 ${
                    selectedBiomarker === name
                      ? "bg-teal-700 dark:bg-teal-600 text-white shadow-apple"
                      : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850"
                  }`}
                >
                  {translateBiomarkerName(name, language)}
                </button>
              ))}
            </div>

            {/* Interactive Chart Card */}
            <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card p-4 sm:p-6">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 p-0">
                <div className="min-w-0">
                  <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                    <span>{translateBiomarkerName(selectedBiomarker, language)}</span>
                    <span className="text-xs sm:text-sm font-normal text-slate-500 dark:text-slate-400">
                      ({activeUnit})
                    </span>
                  </CardTitle>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {activeRefLow !== null && activeRefHigh !== null
                      ? (isRTL
                          ? `النطاق المرجعي الطبيعي: ${activeRefLow} - ${activeRefHigh} ${activeUnit}`
                          : `Normal clinical reference interval: ${activeRefLow} - ${activeRefHigh} ${activeUnit}`)
                      : activeRefHigh !== null
                      ? (isRTL
                          ? `المستوى المستهدف: أقل من ${activeRefHigh} ${activeUnit}`
                          : `Normal target: < ${activeRefHigh} ${activeUnit}`)
                      : (isRTL ? "النطاق المرجعي غير محدد" : "Reference interval not defined")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                    <span className="w-3 h-3 rounded-full bg-teal-600 inline-block flex-shrink-0" />
                    Measured Value
                  </span>
                  {activeRefLow !== null && activeRefHigh !== null && (
                    <span className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 ml-2">
                      <span className="w-3 h-3 rounded-sm bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 inline-block flex-shrink-0" />
                      Normal Range Band
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-6 p-0">
                <div className="w-full h-72 sm:h-80 md:h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 20, right: 15, left: -10, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                      <XAxis
                        dataKey="date"
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                        domain={["auto", "auto"]}
                      />
                      <Tooltip
                        content={(props: any) => {
                          const { active, payload } = props;
                          if (!active || !payload || !payload.length) return null;
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-3 rounded-xl shadow-apple text-xs space-y-1">
                              <p className="font-bold">{data.date}</p>
                              <p className="text-teal-300 font-semibold text-sm">
                                {data.value} {data.unit}
                              </p>
                              <p className="text-slate-400">
                                Status:{" "}
                                <span className={data.isOutOfRange ? "text-rose-400" : "text-emerald-400"}>
                                  {data.isOutOfRange ? "Out of Range" : "In Range"}
                                </span>
                              </p>
                            </div>
                          );
                        }}
                      />

                      {/* Shaded Reference Interval Band */}
                      {activeRefLow !== null && activeRefHigh !== null && (
                        <ReferenceArea
                          y1={activeRefLow}
                          y2={activeRefHigh}
                          fill="#10b981"
                          fillOpacity={0.1}
                        />
                      )}
                      {activeRefHigh !== null && (
                        <ReferenceLine
                          y={activeRefHigh}
                          stroke="#10b981"
                          strokeDasharray="4 4"
                          label={{ value: "Upper Limit", position: "top", fill: "#059669", fontSize: 10 }}
                        />
                      )}
                      {activeRefLow !== null && (
                        <ReferenceLine
                          y={activeRefLow}
                          stroke="#10b981"
                          strokeDasharray="4 4"
                          label={{ value: "Lower Limit", position: "bottom", fill: "#059669", fontSize: 10 }}
                        />
                      )}

                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#0f766e"
                        strokeWidth={3}
                        dot={{ r: 5, fill: "#0f766e", strokeWidth: 2, stroke: "#ffffff" }}
                        activeDot={{ r: 7, fill: "#14b8a6" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Historical Readings Table */}
            <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card p-0 overflow-hidden">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800 p-4 sm:p-5">
                <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                  {translateBiomarkerName(selectedBiomarker, language)} Historical Readings Table
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto w-full">
                  <table className="min-w-[500px] w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-850 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-5 py-3">Collection Date</th>
                        <th className="px-5 py-3">Measured Value</th>
                        <th className="px-5 py-3">Unit</th>
                        <th className="px-5 py-3">Reference Interval</th>
                        <th className="px-5 py-3">Clinical Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {currentBiomarkerResults.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 text-xs sm:text-sm">
                          <td className="px-5 py-3 font-semibold text-slate-800 dark:text-slate-200">
                            {r.collectionDate}
                          </td>
                          <td className="px-5 py-3 font-extrabold text-slate-900 dark:text-white">
                            {r.numericValue}
                          </td>
                          <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                            {r.unit}
                          </td>
                          <td className="px-5 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
                            {r.referenceLow !== null && r.referenceHigh !== null
                              ? `${r.referenceLow} - ${r.referenceHigh}`
                              : r.referenceHigh !== null
                              ? `< ${r.referenceHigh}`
                              : "—"}
                          </td>
                          <td className="px-5 py-3">
                            <Badge variant={r.isOutOfRange ? "danger" : "success"}>
                              {r.isOutOfRange ? "Out of Range" : "In Range"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
