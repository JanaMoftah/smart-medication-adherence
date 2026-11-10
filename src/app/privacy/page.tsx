import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HeartPulse, ArrowLeft, ShieldCheck, Lock, EyeOff, Trash2 } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-3.5 sm:px-6 lg:px-8 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white min-h-[44px] py-2"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Return to Home
        </Link>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Healthcare Privacy &amp; Data Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Privacy Policy &amp; Security Principles
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Last updated: November 2026 &bull; Strict Patient Data Sovereignty Policy
          </p>
        </div>

        <Card className="border-slate-200 dark:border-slate-800 shadow-apple-card bg-white dark:bg-slate-900">
          <CardContent className="p-4 sm:p-6 md:p-8 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Lock className="w-5 h-5 text-teal-600 dark:text-teal-400" /> 1. Zero-Trust Healthcare Architecture
              </h2>
              <p>
                The Smart Medication Adherence Platform enforces strict tenant boundaries at the database engine level.
                All medication schedules, dose logs, and diagnostic laboratory records are stored within dedicated user-namespaced
                subcollections. No other user can access or query your medical data without explicit, cryptographic authorization.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <EyeOff className="w-5 h-5 text-teal-600 dark:text-teal-400" /> 2. Zero-PII Machine Learning Pipeline
              </h2>
              <p>
                When you upload diagnostic laboratory reports, optical character recognition and parsing are executed
                in ephemeral memory. Your personal identifiers, patient names, and addresses are never transmitted to public
                large language model training loops or persisted in external model logs.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" /> 3. Human-in-the-Loop Safeguard
              </h2>
              <p>
                Extracted laboratory values are always classified as unverified candidates until you review, edit, and
                explicitly confirm them. The system never commits unverified AI extractions directly to your clinical biomarker records.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-teal-600 dark:text-teal-400" /> 4. Right to Erasure &amp; Cascading Deletion
              </h2>
              <p>
                You retain complete sovereign ownership over your health records. If you choose to delete your account,
                our system initiates a complete cascading purge: all medications, historical dose logs, uploaded PDFs,
                and caregiver links are permanently erased.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
