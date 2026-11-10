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
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Navbar - Apple Glassmorphism */}
      <header className="border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl sticky top-0 z-30 shadow-apple select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-apple">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">SmartMed</span>
              <span className="hidden sm:inline-block ml-2 rtl:ml-0 rtl:mr-2 px-2.5 py-0.5 text-xs rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold border border-teal-200/60 dark:border-teal-800/60">
                Adherence Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            <LanguageToggle />
            <LightingControl variant="compact" />

            {user || profile ? (
              <Link href="/dashboard">
                <Button variant="primary" size="sm" className="gap-1.5 sm:gap-2 font-semibold min-h-[38px] px-2.5 sm:px-3">
                  <span className="hidden xs:inline">{t("landing.openDashboard")}</span>
                  <span className="xs:hidden">{isRTL ? "اللوحة" : "App"}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-flex">
                  <Button variant="outline" size="sm" className="min-h-[38px]">
                    {t("nav.signIn")}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm" className="min-h-[38px] px-3">
                    {t("nav.register")}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-28 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center space-y-7">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200/60 dark:border-teal-800/60 text-teal-800 dark:text-teal-300 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <span>{t("landing.heroBadge")}</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
          {t("landing.heroTitle")}
        </h1>

        <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
          {t("landing.heroSubtitle")}
        </p>

        {/* Primary CTA Buttons */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/register" className="w-full sm:w-auto">
            <Button size="lg" variant="primary" className="w-full sm:w-auto gap-2 text-base font-bold shadow-apple-card min-h-[48px] px-8">
              {t("nav.register")} <ArrowRight className="w-5 h-5 rtl:rotate-180" />
            </Button>
          </Link>
          <Link href="/login" className="w-full sm:w-auto">
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto gap-2 text-base font-semibold min-h-[48px] px-8"
            >
              {t("nav.signIn")}
            </Button>
          </Link>
        </div>

        {/* Guest Demo Preview Link */}
        <div className="pt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-3">
          <span>{isRTL ? "أو جرّب كزائر:" : "Or explore as guest:"}</span>
          <button
            onClick={() => handleDemoAccess("PATIENT")}
            className="text-teal-700 dark:text-teal-400 hover:underline font-semibold"
          >
            {isRTL ? "معاينة المريض" : "Patient Tour"}
          </button>
          <span>&bull;</span>
          <button
            onClick={() => handleDemoAccess("CAREGIVER")}
            className="text-teal-700 dark:text-teal-400 hover:underline font-semibold"
          >
            {isRTL ? "معاينة مقدم الرعاية" : "Caregiver Tour"}
          </button>
        </div>

        {/* Regulatory Banner */}
        <div className="pt-4">
          <div className="inline-block p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-left rtl:text-right text-xs text-amber-900 dark:text-amber-200 max-w-2xl">
            <p className="font-semibold mb-1 flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" /> {isRTL ? "إخلاء مسؤولية وحدود طبية" : "Medical Disclaimer & Boundaries"}
            </p>
            <p className="opacity-90 leading-relaxed">
              {t("landing.nonDiagnosticNotice")}
            </p>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-16 bg-white dark:bg-slate-900/60 border-y border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {isRTL ? "مُصمم لأعلى معايير الأمان والوضوح والراحة" : "Built for Safety, Clarity, and Peace of Mind"}
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
              {isRTL
                ? "تبسيط تنظيم الجداول الدوائية المعقدة والتقارير المخبرية المتفرقة."
                : "Streamlining complex multi-drug schedules and fragmented laboratory results."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="hover:border-teal-300 dark:hover:border-teal-700 transition-all">
              <CardContent className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{t("landing.feature1Title")}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t("landing.feature1Desc")}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-teal-300 dark:hover:border-teal-700 transition-all">
              <CardContent className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                  <FileCheck2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{t("landing.feature2Title")}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t("landing.feature2Desc")}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-teal-300 dark:hover:border-teal-700 transition-all">
              <CardContent className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                  <LineChart className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{t("landing.feature3Title")}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t("landing.feature3Desc")}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-slate-950 text-slate-400 text-sm border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left rtl:sm:text-right">
          <div className="flex items-center gap-2.5">
            <HeartPulse className="w-5 h-5 text-teal-400 flex-shrink-0" />
            <span className="font-semibold text-white">{t("common.appName")} &bull; {t("common.appTagline")}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs">
            <Link href="/privacy" className="hover:text-white transition-colors min-h-[36px] inline-flex items-center">{t("nav.privacy")}</Link>
            <Link href="/terms" className="hover:text-white transition-colors min-h-[36px] inline-flex items-center">{t("nav.terms")}</Link>
            <span className="text-slate-500">{isRTL ? "متوافق مع معايير الوصول WCAG 2.1 AA" : "WCAG 2.1 AA Compliant"}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
