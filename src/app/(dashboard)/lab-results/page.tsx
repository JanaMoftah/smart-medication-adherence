"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, LineChart, Upload, Search, Calendar, AlertCircle } from "lucide-react";
import { LabResult } from "@/types";
import { getConfirmedLabResults } from "@/features/laboratory/actions";

export default function LabResultsPage() {
  const { profile } = useAuth();
  const [results, setResults] = useState<LabResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterOutOfRange, setFilterOutOfRange] = useState(false);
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
    } finally {
      setLoading(false);
    }
  };

  const filteredResults = results.filter((r) => {
    const matchesSearch =
      r.testName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.unit.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRange = filterOutOfRange ? r.isOutOfRange : true;
    return matchesSearch && matchesRange;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              Confirmed Laboratory Biomarkers
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              Verified clinical test readings extracted from your diagnostic laboratory panels
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Link href="/lab-results/trends" className="w-full sm:w-auto">
              <Button variant="primary" size="sm" className="gap-2 shadow-apple w-full sm:w-auto min-h-[44px]">
                <LineChart className="w-4 h-4 flex-shrink-0" /> Biomarker Trend Charts
              </Button>
            </Link>
            <Link href="/lab-reports/upload" className="w-full sm:w-auto">
              <Button variant="outline" size="sm" className="gap-2 w-full sm:w-auto min-h-[44px]">
                <Upload className="w-4 h-4 flex-shrink-0" /> Upload Report
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-apple">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search biomarker name or unit..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none min-h-[44px]"
            />
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto text-xs py-1">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300 min-h-[44px]">
              <input
                type="checkbox"
                checked={filterOutOfRange}
                onChange={(e) => setFilterOutOfRange(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
              />
              Show Out-of-Range Only
            </label>
          </div>
        </div>

        {/* Results Table Card */}
        <Card className="border-slate-200/80 dark:border-slate-800 p-0 overflow-hidden shadow-apple-card">
          <CardContent className="p-0">
            {loading ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">Loading verified biomarkers...</div>
            ) : filteredResults.length === 0 ? (
              <div className="p-8 sm:p-12 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">No Laboratory Results Found</h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed px-4">
                  {searchQuery
                    ? `No biomarkers match the filter "${searchQuery}".`
                    : "Upload a laboratory report and confirm extracted biomarkers to populate your clinical chart."}
                </p>
                <Link href="/lab-reports/upload" className="inline-block pt-2">
                  <Button variant="primary" size="md">
                    Upload Lab Report
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="min-w-[680px] w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-850 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-5 py-3.5">Biomarker Name</th>
                      <th className="px-5 py-3.5">Measured Reading</th>
                      <th className="px-5 py-3.5">Standard Unit</th>
                      <th className="px-5 py-3.5">Reference Range</th>
                      <th className="px-5 py-3.5">Clinical Status</th>
                      <th className="px-5 py-3.5">Collection Date</th>
                      <th className="px-5 py-3.5 text-right">Trend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredResults.map((res) => (
                      <tr
                        key={res.id}
                        className={`hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors ${
                          res.isOutOfRange ? "bg-rose-50/20 dark:bg-rose-950/20" : ""
                        }`}
                      >
                        <td className="px-5 py-4 font-bold text-slate-900 dark:text-white">
                          {res.testName}
                          {res.testCode && (
                            <span className="ml-2 text-xs font-normal text-slate-400">
                              (LOINC: {res.testCode})
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 font-extrabold text-slate-900 dark:text-white text-base">
                          {res.numericValue}
                        </td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-400 font-medium">
                          {res.unit}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {res.referenceLow !== null && res.referenceHigh !== null
                            ? `${res.referenceLow} - ${res.referenceHigh}`
                            : res.referenceHigh !== null
                            ? `< ${res.referenceHigh}`
                            : res.referenceLow !== null
                            ? `> ${res.referenceLow}`
                            : "—"}
                        </td>
                        <td className="px-5 py-4">
                          {res.isOutOfRange ? (
                            <Badge variant="danger">Out of Range</Badge>
                          ) : (
                            <Badge variant="success">Normal</Badge>
                          )}
                        </td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-400 text-xs whitespace-nowrap">
                          {res.collectionDate}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link href={`/lab-results/trends`}>
                            <Button variant="ghost" size="sm" className="text-xs text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-300 min-h-[44px]">
                              View Trend &rarr;
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
