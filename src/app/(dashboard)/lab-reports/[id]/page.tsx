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
          testName: c.canonicalName,
          testCode: c.testCode,
          numericValue: Number(c.numericValue),
          unit: c.unit,
          referenceLow: c.referenceLow,
          referenceHigh: c.referenceHigh,
          isOutOfRange: c.isOutOfRange,
        })),
      });

      router.push("/lab-results/trends");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm lab results.";
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center text-slate-400">Loading lab extraction review...</div>
      </DashboardLayout>
    );
  }

  if (!report) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center space-y-4">
          <p className="text-slate-600">Lab report document not found.</p>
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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Link
            href="/lab-reports"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Lab Reports
          </Link>

          {!isAlreadyVerified && (
            <Button
              variant="success"
              onClick={handleConfirmAndSave}
              isLoading={isSaving}
              className="gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" /> Confirm &amp; Save Verified Results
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Document File
            </label>
            <p className="font-bold text-slate-900 text-sm mt-0.5 truncate">{report.fileName}</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Performing Facility
            </label>
            <input
              type="text"
              value={labFacility}
              onChange={(e) => setLabFacility(e.target.value)}
              disabled={isAlreadyVerified}
              className="mt-0.5 w-full font-medium text-slate-900 text-sm border-b border-dashed border-slate-300 focus:border-teal-600 focus:outline-none bg-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Sample Collection Date
            </label>
            <input
              type="date"
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
              disabled={isAlreadyVerified}
              className="mt-0.5 font-medium text-slate-900 text-sm border-b border-dashed border-slate-300 focus:border-teal-600 focus:outline-none bg-transparent"
            />
          </div>
        </div>

        {/* Candidates Table Card */}
        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                Extracted Biomarker Review
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Review, correct, or discard values before committing to your permanent record
              </p>
            </div>

            {!isAlreadyVerified && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddCandidate}
                className="text-xs gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Missing Test
              </Button>
            )}
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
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
                <tbody className="divide-y divide-slate-100">
                  {candidates.map((cand, idx) => (
                    <tr
                      key={cand.candidateId || idx}
                      className={`hover:bg-slate-50/50 transition-colors ${
                        cand.isOutOfRange ? "bg-rose-50/20" : ""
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
                          className="w-full font-semibold text-slate-900 text-sm border-b border-transparent hover:border-slate-300 focus:border-teal-600 focus:outline-none bg-transparent"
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
                          className="w-24 font-bold text-slate-900 text-sm border-b border-transparent hover:border-slate-300 focus:border-teal-600 focus:outline-none bg-transparent"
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
                          className="w-20 text-slate-600 text-xs border-b border-transparent hover:border-slate-300 focus:border-teal-600 focus:outline-none bg-transparent"
                        />
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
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
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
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
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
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
