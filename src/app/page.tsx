"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  HeartPulse,
  Pill,
  Clock,
  FileCheck2,
  LineChart,
  Users,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { LightingControl } from "@/components/ui/lighting-control";

export default function LandingPage() {
  const { user, profile, signInAsDemo } = useAuth();
  const router = useRouter();

  const handleDemoAccess = (role: "PATIENT" | "CAREGIVER" = "PATIENT") => {
    signInAsDemo(role);
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-md">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-lg text-slate-900 tracking-tight">SmartMed</span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-xs rounded-full bg-teal-100 text-teal-800 font-semibold">
                Healthcare Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LightingControl variant="compact" />

            {user || profile ? (
              <Link href="/dashboard">
                <Button variant="primary" size="sm" className="gap-2">
                  Open Dashboard <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    Create Account
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          <span>Patient-Controlled Health & Adherence Platform</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Master Your Medication Routine &amp; Track Lab Biomarkers
        </h1>

        <p className="text-lg md:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
          An AI-assisted, privacy-first healthcare application designed to organize medication regimens,
          log adherence, extract diagnostic lab reports with optical recognition, and securely share updates with authorized caregivers.
        </p>

        {/* Primary CTA Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/register" className="w-full sm:w-auto">
            <Button size="lg" variant="primary" className="w-full sm:w-auto gap-2 text-base">
              Get Started Free <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
          <Button
            size="lg"
            variant="outline"
            onClick={() => handleDemoAccess("PATIENT")}
            className="w-full sm:w-auto gap-2 text-base bg-white"
          >
            Launch Demo (Patient Persona)
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => handleDemoAccess("CAREGIVER")}
            className="w-full sm:w-auto gap-2 text-sm text-slate-600 hover:text-slate-900"
          >
            Caregiver View
          </Button>
        </div>

        {/* Regulatory Banner */}
        <div className="pt-6">
          <div className="inline-block p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-left text-xs text-amber-900 max-w-2xl">
            <p className="font-semibold mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-700" /> Medical Disclaimer &amp; Boundaries
            </p>
            <p className="opacity-90">
              SmartMed is an organizational tracking tool and does not provide medical diagnoses, clinical advice,
              prescription issuance, or drug-drug contraindication warnings. Never adjust doses without consulting your physician.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-12 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Built for Safety, Clarity, and Peace of Mind
            </h2>
            <p className="mt-2 text-base text-slate-500">
              Streamlining complex multi-drug schedules and fragmented laboratory results.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="hover:border-teal-300 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Adaptive Dosing Schedules</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Support for daily, interval (e.g., every 3 days), and specific-day regimens.
                  One-tap adherence logging with reason capture for skipped doses.
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-teal-300 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <FileCheck2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">AI Laboratory Extraction</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Upload PDF or scanned laboratory sheets. Our optical parser extracts values and units,
                  requiring human review before saving confirmed results.
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-teal-300 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <LineChart className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Longitudinal Biomarker Trends</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Visualize HbA1c, fasting glucose, lipid panels, and kidney biomarkers over time
                  with standard clinical reference range bands.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-slate-900 text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-teal-400" />
            <span className="font-semibold text-white">Smart Medication Adherence</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms of Use</Link>
            <span>WCAG 2.1 AA Compliant</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
