import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, ShieldCheck } from "lucide-react";

export default function TermsOfUsePage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Home
        </Link>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Clinical Boundaries &amp; Medical Terms</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Terms of Use &amp; Medical Disclaimer
          </h1>
          <p className="text-sm text-slate-500">
            Last updated: November 2026 &bull; Mandatory Healthcare User Acknowledgment
          </p>
        </div>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="pt-6 space-y-6 text-sm text-slate-700 leading-relaxed">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
              CRITICAL NOTICE: SmartMed is strictly an organizational adherence tool and health tracking software platform.
              It is NOT an FDA-cleared medical device, NOT a prescription dispenser, and NOT a replacement for a licensed physician or pharmacist.
            </div>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900">1. Non-Diagnostic Nature</h2>
              <p>
                The platform does not diagnose medical conditions, evaluate symptoms, recommend treatment modifications,
                or advise on drug-drug interactions. Never adjust, increase, taper, or hold prescribed medications without
                direct instructions from your licensed healthcare provider.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900">2. Reminder Best-Effort Delivery</h2>
              <p>
                Medication reminders (via in-app alerts, browser notifications, or push services) are delivered on a best-effort
                basis. Factors including device battery optimization, muted sound, operating system focus modes, and network dropouts
                can delay or suppress notifications. You must maintain your own independent medication routine.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900">3. Human Review of Laboratory Extractions</h2>
              <p>
                While our optical character recognition and parsing algorithms achieve high accuracy on standard clinical reports,
                optical artifacts or low-resolution scans can result in misread digits. You are solely responsible for reviewing
                and confirming extracted lab values against your original paper or PDF report before relying on historical trend visualizations.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
