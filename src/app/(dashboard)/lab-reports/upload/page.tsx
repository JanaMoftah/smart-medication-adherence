"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Upload, FileText, ArrowLeft, Sparkles, CheckCircle2 } from "lucide-react";
import { processLabReportExtraction } from "@/features/laboratory/actions";

const SAMPLE_QUEST_REPORT_TEXT = `QUEST DIAGNOSTICS - CLINICAL PATHOLOGY REPORT
Specimen Collected: 2026-10-14
Performing Facility: Quest Diagnostics Clinical Laboratories

Test Name              In Range    Out Of Range    Reference Range    Units
HEMOGLOBIN A1c                     6.1             4.0 - 5.6          %
FASTING GLUCOSE        94                          70 - 99            mg/dL
TOTAL CHOLESTEROL      184                         <200               mg/dL
HDL CHOLESTEROL        46                          >40                mg/dL
TRIGLYCERIDES                      162             <150               mg/dL
SERUM CREATININE       0.9                         0.7 - 1.3          mg/dL
eGFR                   88                          >60                mL/min/1.73m2
TSH                    2.1                         0.4 - 4.0          uIU/mL`;

export default function UploadLabReportPage() {
  const router = useRouter();
  const { profile } = useAuth();

  const [fileName, setFileName] = useState("Quest_Diagnostics_Panel_October_2026.pdf");
  const [reportText, setReportText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleLoadSample = () => {
    setFileName("Quest_Diagnostics_Quarterly_Panel.pdf");
    setReportText(SAMPLE_QUEST_REPORT_TEXT);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!profile?.uid) {
      setError("User session missing. Please sign in.");
      return;
    }

    if (!reportText.trim()) {
      setError("Please paste or upload document text to extract biomarkers.");
      return;
    }

    setIsProcessing(true);
    try {
      const reportId = `rep_${Date.now()}`;
      await processLabReportExtraction(profile.uid, reportId, reportText);
      router.push(`/lab-reports/${reportId}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Document extraction failed.";
      setError(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6 w-full min-w-0">
        <Link
          href="/lab-reports"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to Lab Reports
        </Link>

        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
              Upload Diagnostic Laboratory Report
            </CardTitle>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              PDF or image text extraction with optical recognition and human verification
            </p>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {error && <Alert variant="danger">{error}</Alert>}

            {/* Quick Demo Sample Helper */}
            <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-teal-900 dark:text-teal-200">
              <div className="min-w-0">
                <span className="font-bold block mb-0.5 flex items-center gap-1.5 text-teal-800 dark:text-teal-300">
                  <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" /> Instant Demonstration Sample
                </span>
                <span className="leading-relaxed block">Load a realistic Quest Diagnostics panel (HbA1c, Glucose, Lipid, Renal) to test extraction.</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLoadSample}
                className="bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700 text-xs flex-shrink-0 w-full sm:w-auto min-h-[44px]"
              >
                Load Sample Panel
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Document Filename
                </label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none min-h-[44px]"
                  required
                />
              </div>

              {/* Document Text / PDF Layer Ingest Box */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Document Text or OCR Text Layer
                  </label>
                  <span className="text-xs text-slate-400">PDF text or raw lab text</span>
                </div>
                <textarea
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  rows={9}
                  placeholder="Paste laboratory report text here, or click 'Load Sample Panel' above..."
                  className="w-full font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none leading-relaxed"
                  required
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">Human-in-the-Loop Safeguard</p>
                <p>
                  Extracted biomarkers are displayed in candidate review mode first. No lab values will be committed
                  to your medical chart or trends without your explicit review and confirmation.
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Link href="/lab-reports" className="w-full sm:w-auto">
                  <Button type="button" variant="outline" className="w-full sm:w-auto min-h-[44px]">
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isProcessing}
                  className="gap-2 w-full sm:w-auto min-h-[44px]"
                >
                  <FileText className="w-4 h-4 flex-shrink-0" /> Extract Biomarkers &rarr;
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
