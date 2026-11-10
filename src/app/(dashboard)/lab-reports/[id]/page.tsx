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
  FileText,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Plus,
  ShieldCheck,
  Check,
} from "lucide-react";
import { LabReport, BiomarkerCandidate } from "@/types";
import { getLabReportById, confirmLabResults } from "@/features/laboratory/actions";

export default function LabReportReviewPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  const reportId = params.id as string;

  const [report, setReport] = useState<LabReport | null>(null);
  const [candidates, setCandidates] = useState<BiomarkerCandidate[]>([]);
  const [collectionDate, setCollectionDate] = useState("");
  const [labFacility, setLabFacility] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.uid && reportId) {
      loadReport(profile.uid, reportId);
    }
  }, [profile, reportId]);

  const loadReport = async (uid: string, repId: string) => {
    setLoading(true);
    try {
      const data = await getLabReportById(uid, repId);
      if (data) {
        setReport(data);
        setCollectionDate(data.collectionDate || new Date().toISOString().split("T")[0]);
        setLabFacility(data.labFacility || "Quest Diagnostics");
        setCandidates(data.rawExtraction?.candidates || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCandidate = (index: number, field: keyof BiomarkerCandidate, value: any) => {
    const updated = [...candidates];
    updated[index] = { ...updated[index], [field]: value };
    setCandidates(updated);
  };

  const handleDeleteCandidate = (index: number) => {
    setCandidates(candidates.filter((_, i) => i !== index));
  };

  const handleAddCandidate = () => {
    const newCand: BiomarkerCandidate = {
      candidateId: `cand_${Date.now()}`,
      rawText: "Manual entry",
      canonicalName: "New Test",
      numericValue: 0.0,
      unit: "mg/dL",
      referenceLow: null,
      referenceHigh: null,
      isOutOfRange: false,
      confidence: 1.0,
      ambiguities: [],
    };
    setCandidates([...candidates, newCand]);
  };

  const handleConfirmAndSave = async () => {
    if (!profile?.uid || !reportId) return;
    setError(null);

    if (candidates.length === 0) {
      setError("At least one biomarker row is required.");
      return;
    }

    setIsSaving(true);
    try {
      await confirmLabResults(profile.uid, {
        reportId,
        collectionDate,
        labFacility,
        results: candidates.map((c) => ({
          candidateId: c.candidateId,
          testName: c.canonicalName,
          testCode: c.testCode,
          numericValue: Number(c.numericValue) || 0,
          unit: c.unit,
          referenceLow: c.referenceLow,
          referenceHigh: c.referenceHigh,
          isOutOfRange: c.isOutOfRange,
        })),
      });

      router.push("/lab-results");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm lab values.";
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center text-slate-400">Loading document extraction...</div>
      </DashboardLayout>
    );
  }

  if (!report) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center space-y-4">
          <p className="text-slate-600 dark:text-slate-400">Laboratory report not found or may have been deleted.</p>
          <Link href="/lab-reports">
            <Button variant="outline">Back to Lab Reports</Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const isAlreadyVerified = report.status === "VERIFIED";

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 w-full min-w-0">
        {/* Navigation Breadcrumb & Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            href="/lab-reports"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to Lab Reports
          </Link>

          {!isAlreadyVerified && (
            <Button
              variant="success"
              onClick={handleConfirmAndSave}
              isLoading={isSaving}
              className="gap-2 shadow-apple w-full sm:w-auto min-h-[44px]"
            >
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> Confirm &amp; Save Verified Results
            </Button>
          )}
        </div>

        {isAlreadyVerified && (
          <Alert variant="success" title="Results Confirmed &amp; Verified">
            These biomarkers have already been verified and committed to your health chart. You can track their historical trajectory in the Biomarker Trends tab.
          </Alert>
        )}

        {error && <Alert variant="danger">{error}</Alert>}

        {/* Metadata Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-apple">
          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Document File
            </label>
            <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5 truncate">{report.fileName}</p>
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Performing Facility
            </label>
            <input
              type="text"
              value={labFacility}
              onChange={(e) => setLabFacility(e.target.value)}
              disabled={isAlreadyVerified}
              className="mt-0.5 w-full font-medium text-slate-900 dark:text-white text-sm border-b border-dashed border-slate-300 dark:border-slate-700 focus:border-teal-600 focus:outline-none bg-transparent"
            />
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Sample Collection Date
            </label>
            <input
              type="date"
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
              disabled={isAlreadyVerified}
              className="mt-0.5 font-medium text-slate-900 dark:text-white text-sm border-b border-dashed border-slate-300 dark:border-slate-700 focus:border-teal-600 focus:outline-none bg-transparent"
            />
          </div>
        </div>

        {/* Candidates Table Card */}
        <Card className="border-slate-200/80 dark:border-slate-800 p-0 overflow-hidden">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 p-4 sm:p-5">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
                Extracted Biomarker Review
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                Review, correct, or discard values before committing to your permanent record
              </p>
            </div>

            {!isAlreadyVerified && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddCandidate}
                className="text-xs gap-1 self-start sm:self-auto min-h-[44px]"
              >
                <Plus className="w-3.5 h-3.5" /> Add Missing Test
              </Button>
            )}
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto w-full">
              <table className="min-w-[660px] w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-850 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Biomarker Name</th>
                    <th className="px-4 py-3">Measured Value</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Reference Range</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Confidence</th>
                    {!isAlreadyVerified && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {candidates.map((cand, idx) => (
                    <tr
                      key={cand.candidateId || idx}
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors ${
                        cand.isOutOfRange ? "bg-rose-50/20 dark:bg-rose-950/20" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={cand.canonicalName}
                          onChange={(e) =>
                            handleUpdateCandidate(idx, "canonicalName", e.target.value)
                          }
                          disabled={isAlreadyVerified}
                          className="w-full font-semibold text-slate-900 dark:text-white text-sm border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-teal-600 focus:outline-none bg-transparent"
                        />
                      </td>

                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="any"
                          value={cand.numericValue}
                          onChange={(e) =>
                            handleUpdateCandidate(idx, "numericValue", parseFloat(e.target.value) || 0)
                          }
                          disabled={isAlreadyVerified}
                          className="w-24 font-bold text-slate-900 dark:text-white text-sm border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-teal-600 focus:outline-none bg-transparent"
                        />
                      </td>

                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={cand.unit}
                          onChange={(e) =>
                            handleUpdateCandidate(idx, "unit", e.target.value)
                          }
                          disabled={isAlreadyVerified}
                          className="w-20 text-slate-600 dark:text-slate-300 text-xs border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-teal-600 focus:outline-none bg-transparent"
                        />
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {cand.referenceLow !== null && cand.referenceHigh !== null
                          ? `${cand.referenceLow} - ${cand.referenceHigh}`
                          : cand.referenceHigh !== null
                          ? `< ${cand.referenceHigh}`
                          : cand.referenceLow !== null
                          ? `> ${cand.referenceLow}`
                          : "—"}
                      </td>

                      <td className="px-4 py-3">
                        {cand.isOutOfRange ? (
                          <Badge variant="danger">Out of Range</Badge>
                        ) : (
                          <Badge variant="success">Normal</Badge>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                            cand.confidence >= 0.85
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {Math.round(cand.confidence * 100)}%
                        </span>
                      </td>

                      {!isAlreadyVerified && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteCandidate(idx)}
                            className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
                            title="Discard this row"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
