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
import { useLanguage } from "@/lib/i18n/language-context";
import { LightingControl } from "@/components/ui/lighting-control";
import { LanguageToggle } from "@/components/ui/language-toggle";

export default function LandingPage() {
  const { user, profile, signInAsDemo } = useAuth();
  const { t, isRTL } = useLanguage();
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

          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <LightingControl variant="compact" />

            {user || profile ? (
              <Link href="/dashboard">
                <Button variant="primary" size="sm" className="gap-2 font-semibold">
                  {t("landing.openDashboard")} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    {t("nav.signIn")}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    {t("nav.register")}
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
          <span>{t("landing.heroBadge")}</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
          {t("landing.heroTitle")}
        </h1>

        <p className="text-lg md:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
          {t("landing.heroSubtitle")}
        </p>

        {/* Primary CTA Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/register" className="w-full sm:w-auto">
            <Button size="lg" variant="primary" className="w-full sm:w-auto gap-2 text-base font-bold shadow-md">
              {t("nav.register")} <ArrowRight className="w-5 h-5 rtl:rotate-180" />
            </Button>
          </Link>
          <Link href="/login" className="w-full sm:w-auto">
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto gap-2 text-base bg-white font-semibold"
            >
              {t("nav.signIn")}
            </Button>
          </Link>
        </div>

        {/* Guest Demo Preview Link */}
        <div className="pt-2 text-xs text-slate-500 flex items-center justify-center gap-3">
          <span>{isRTL ? "أو جرّب كزائر:" : "Or explore as guest:"}</span>
          <button
            onClick={() => handleDemoAccess("PATIENT")}
            className="text-teal-700 hover:underline font-semibold"
          >
            {isRTL ? "معاينة المريض" : "Patient Tour"}
          </button>
          <span>•</span>
          <button
            onClick={() => handleDemoAccess("CAREGIVER")}
            className="text-blue-700 hover:underline font-semibold"
          >
            {isRTL ? "معاينة مقدم الرعاية" : "Caregiver Tour"}
          </button>
        </div>

        {/* Regulatory Banner */}
        <div className="pt-6">
          <div className="inline-block p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-left rtl:text-right text-xs text-amber-900 max-w-2xl">
            <p className="font-semibold mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-700" /> {isRTL ? "إخلاء مسؤولية وحدود طبية" : "Medical Disclaimer & Boundaries"}
            </p>
            <p className="opacity-90">
              {t("landing.nonDiagnosticNotice")}
            </p>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-12 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {isRTL ? "مُصمم لأعلى معايير الأمان والوضوح والراحة" : "Built for Safety, Clarity, and Peace of Mind"}
            </h2>
            <p className="mt-2 text-base text-slate-500">
              {isRTL
                ? "تبسيط تنظيم الجداول الدوائية المعقدة والتقارير المخبرية المتفرقة."
                : "Streamlining complex multi-drug schedules and fragmented laboratory results."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="hover:border-teal-300 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{t("landing.feature1Title")}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {t("landing.feature1Desc")}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-teal-300 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <FileCheck2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{t("landing.feature2Title")}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {t("landing.feature2Desc")}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-teal-300 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <LineChart className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{t("landing.feature3Title")}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {t("landing.feature3Desc")}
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
            <span className="font-semibold text-white">{t("common.appName")} &bull; {t("common.appTagline")}</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <Link href="/privacy" className="hover:text-white">{t("nav.privacy")}</Link>
            <Link href="/terms" className="hover:text-white">{t("nav.terms")}</Link>
            <span>{isRTL ? "متوافق مع معايير الوصول WCAG 2.1 AA" : "WCAG 2.1 AA Compliant"}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
