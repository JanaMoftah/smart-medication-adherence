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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t("labTrends.title")}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t("labTrends.subtitle")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/lab-reports/upload">
              <Button variant="primary" size="sm" className="gap-2 font-semibold">
                <Upload className="w-4 h-4" /> {t("labReports.uploadButton")}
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
          <div className="py-16 text-center text-slate-400">{t("common.loading")}</div>
        ) : results.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <LineChartIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">
              {isRTL ? "لا توجد نتائج مخبرية معتمدة" : "No Confirmed Lab Results"}
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              {isRTL
                ? "ارفع تقريراً مخبرياً وأكّد النتائج المستخرجة لرسم وتتبع مؤشراتك الصحية عبر الزمن."
                : "Upload a lab report and confirm the extracted values to visualize your historical health trajectories."}
            </p>
            <Link href="/lab-reports/upload">
              <Button variant="primary" size="sm" className="mt-2">
                {t("labReports.uploadButton")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Biomarker Selector Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {availableBiomarkers.map((name) => (
                <button
                  key={name}
                  onClick={() => setSelectedBiomarker(name)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap min-h-[44px] ${
                    selectedBiomarker === name
                      ? "bg-teal-700 text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {translateBiomarkerName(name, language)}
                </button>
              ))}
            </div>

            {/* Interactive Chart Card */}
            <Card className="border-slate-200">
              <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    {translateBiomarkerName(selectedBiomarker, language)}
                    <span className="text-sm font-normal text-slate-500">
                      ({activeUnit})
                    </span>
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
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

                <div className="flex items-center gap-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-teal-600 inline-block" />
                    Measured Value
                  </span>
                  {activeRefLow !== null && activeRefHigh !== null && (
                    <span className="flex items-center gap-1.5 font-medium text-emerald-700 ml-3">
                      <span className="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300 inline-block" />
                      Normal Range Band
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-6">
                <div className="w-full h-72 sm:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="date"
                        stroke="#64748b"
                        fontSize={12}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#64748b"
                        fontSize={12}
                        tickLine={false}
                        domain={["auto", "auto"]}
                      />
                      <Tooltip
                        content={(props: any) => {
                          const { active, payload } = props;
                          if (!active || !payload || !payload.length) return null;
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1">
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
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Historical Table */}
            <Card className="border-slate-200">
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="text-base font-bold text-slate-900">
                  Confirmed History for {selectedBiomarker}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3">Collection Date</th>
                        <th className="px-6 py-3">Measured Reading</th>
                        <th className="px-6 py-3">Unit</th>
                        <th className="px-6 py-3">Reference Range</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {currentBiomarkerResults.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-3.5 font-medium text-slate-900">
                            {r.collectionDate}
                          </td>
                          <td className="px-6 py-3.5 font-bold text-slate-900">
                            {r.numericValue}
                          </td>
                          <td className="px-6 py-3.5 text-slate-500">{r.unit}</td>
                          <td className="px-6 py-3.5 text-xs text-slate-500">
                            {r.referenceLow !== null && r.referenceHigh !== null
                              ? `${r.referenceLow} - ${r.referenceHigh}`
                              : r.referenceHigh !== null
                              ? `< ${r.referenceHigh}`
                              : r.referenceLow !== null
                              ? `> ${r.referenceLow}`
                              : "—"}
                          </td>
                          <td className="px-6 py-3.5">
                            {r.isOutOfRange ? (
                              <Badge variant="danger">Out of Range</Badge>
                            ) : (
                              <Badge variant="success">Normal</Badge>
                            )}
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
