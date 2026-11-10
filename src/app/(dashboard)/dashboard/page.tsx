"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import {
  HeartPulse,
  Pill,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  FileText,
  CalendarCheck2,
  Users,
  Sun,
  SunMedium,
  Moon,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { Medication, MedicationSchedule, ScheduledDoseSlot, DoseLog, LabReport } from "@/types";
import { getMedications, getSchedules, seedStarterMedications } from "@/features/medications/actions";
import { getDoseLogs, logDose } from "@/features/dose-logs/actions";
import { getLabReports } from "@/features/laboratory/actions";
import { generateDailySlots, calculateAdherenceMetrics, getLocalDateString } from "@/lib/dates/timezone";
import { ActiveReminderAlert } from "@/components/reminders/active-reminder-alert";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName, translateInstruction } from "@/lib/i18n/translations";
import Link from "next/link";

export default function DashboardPage() {
  const { user, profile, isDemoUser, loading: authLoading } = useAuth();
  const { t, language, isRTL } = useLanguage();
  const router = useRouter();

  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [seedingLoading, setSeedingLoading] = useState(false);

  // Skip Modal State
  const [skipModalSlot, setSkipModalSlot] = useState<ScheduledDoseSlot | null>(null);
  const [skipReason, setSkipReason] = useState<string>("FORGOT");
  const [skipNote, setSkipNote] = useState<string>("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const todayStr = getLocalDateString(new Date(), profile?.timeZone);

  useEffect(() => {
    if (!authLoading && !user && !profile) {
      router.push("/login");
      return;
    }

    if (profile?.uid) {
      loadDashboardData(profile.uid);
    }
  }, [authLoading, user, profile, router]);

  const loadDashboardData = async (uid: string) => {
    setIsLoading(true);
    try {
      const [meds, scheds, logs, reps] = await Promise.all([
        getMedications(uid),
        getSchedules(uid),
        getDoseLogs(uid, 30),
        getLabReports(uid),
      ]);
      setMedications(meds);
      setSchedules(scheds);
      setDoseLogs(logs);
      setLabReports(reps);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTakeDose = async (slot: ScheduledDoseSlot) => {
    if (!profile?.uid) return;
    setActionLoading(slot.slotId);
    try {
      await logDose(profile.uid, {
        medicationId: slot.medicationId,
        scheduleId: slot.scheduleId,
        medicationName: slot.medicationName,
        scheduledTime: slot.scheduledTime,
        scheduledDate: todayStr,
        status: "TAKEN",
      });
      await loadDashboardData(profile.uid);
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadStarterMedications = async () => {
    if (!profile?.uid) return;
    setSeedingLoading(true);
    try {
      await seedStarterMedications(profile.uid);
      await loadDashboardData(profile.uid);
    } catch (err) {
      console.error("Error seeding medications:", err);
    } finally {
      setSeedingLoading(false);
    }
  };

  const handleConfirmSkip = async () => {
    if (!profile?.uid || !skipModalSlot) return;
    setActionLoading(skipModalSlot.slotId);
    try {
      await logDose(profile.uid, {
        medicationId: skipModalSlot.medicationId,
        scheduleId: skipModalSlot.scheduleId,
        medicationName: skipModalSlot.medicationName,
        scheduledTime: skipModalSlot.scheduledTime,
        scheduledDate: todayStr,
        status: "SKIPPED",
        skipReason: skipReason as any,
        notes: skipNote || undefined,
      });
      setSkipModalSlot(null);
      await loadDashboardData(profile.uid);
    } finally {
      setActionLoading(null);
    }
  };

  const todaySlots = generateDailySlots(medications, schedules, todayStr, doseLogs);
  const takenCount = todaySlots.filter((s) => s.status === "TAKEN").length;
  const skippedCount = todaySlots.filter((s) => s.status === "SKIPPED").length;
  const metrics = calculateAdherenceMetrics(todaySlots.length, takenCount, skippedCount);

  const pendingLabReviews = labReports.filter((r) => r.status === "EXTRACTED");

  // Group slots into chronological time buckets for the Apple Health Regimen Timeline
  const morningSlots = todaySlots.filter((s) => s.scheduledTime < "12:00");
  const afternoonSlots = todaySlots.filter((s) => s.scheduledTime >= "12:00" && s.scheduledTime < "17:00");
  const eveningSlots = todaySlots.filter((s) => s.scheduledTime >= "17:00");

  const timelineSections = [
    {
      title: isRTL ? "جرعات الصباح" : "Morning Regimen",
      icon: Sun,
      slots: morningSlots,
      badge: isRTL ? "قبل 12:00 ظهراً" : "Before 12:00 PM",
    },
    {
      title: isRTL ? "جرعات الظهيرة" : "Afternoon Regimen",
      icon: SunMedium,
      slots: afternoonSlots,
      badge: isRTL ? "12:00 - 05:00 عصراً" : "12:00 PM - 5:00 PM",
    },
    {
      title: isRTL ? "جرعات المساء وقبل النوم" : "Evening & Bedtime",
      icon: Moon,
      slots: eveningSlots,
      badge: isRTL ? "بعد 05:00 مساءً" : "After 5:00 PM",
    },
  ].filter((sec) => sec.slots.length > 0);

  // SVG Progress Ring Calculations
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset =
    todaySlots.length === 0
      ? 0
      : ringCircumference - (metrics.adherencePercentage / 100) * ringCircumference;

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8 max-w-6xl mx-auto w-full min-w-0">
        {/* Header Greeting & Date Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold mb-2">
              <CalendarCheck2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
              <span className="truncate">{todayStr}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              {isRTL
                ? `مرحباً بك، ${profile?.displayName?.split(" ")[0] || "المريض"}`
                : `Good day, ${profile?.displayName?.split(" ")[0] || "Patient"}`}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isRTL
                ? "إليك برنامج أدويتك المنظم ومستوى الالتزام لليوم."
                : "Your daily medication regimen organized by chronological cadence."}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Link href="/medications/new" className="w-full sm:w-auto">
              <Button variant="primary" size="md" className="gap-2 shadow-apple w-full sm:w-auto">
                <Pill className="w-4 h-4 flex-shrink-0" /> {t("medications.addNew")}
              </Button>
            </Link>
          </div>
        </div>

        {/* Real-time Dose Reminder Alert Banner */}
        <ActiveReminderAlert slots={todaySlots} onTakeDose={handleTakeDose} />

        {/* Pending Lab Extraction Banner Alert */}
        {pendingLabReviews.length > 0 && (
          <Alert
            variant="warning"
            title={isRTL ? "تحليل مخبري بانتظار المراجعة" : "Laboratory Report Ready for Review"}
          >
            {isRTL
              ? `لديك ${pendingLabReviews.length} تقرير مخبري بانتظار مراجعتك وتأكيدك. `
              : `You have ${pendingLabReviews.length} diagnostic laboratory report waiting for your confirmation. `}
            <Link
              href={`/lab-reports/${pendingLabReviews[0].id}`}
              className="font-bold underline ml-1 rtl:mr-1 hover:text-amber-950 dark:hover:text-amber-200"
            >
              {isRTL ? "مراجعة المؤشرات الآن ←" : "Review extracted biomarkers now →"}
            </Link>
          </Alert>
        )}

        {/* SIGNATURE ELEMENT: Apple Health Adherence Progress Hub */}
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-8 shadow-apple-card transition-all w-full min-w-0">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
            {/* Left: Glanceable Activity Ring & Narrative */}
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left rtl:sm:text-right w-full lg:w-auto">
              {/* Circular Adherence Ring */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 sm:w-28 sm:h-28 transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    className="stroke-slate-100 dark:stroke-slate-800"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    className="stroke-teal-600 dark:stroke-teal-400 transition-all duration-700 ease-out"
                    strokeWidth="10"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringStrokeOffset}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {metrics.adherencePercentage}%
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {isRTL ? "الالتزام" : "Score"}
                  </span>
                </div>
              </div>

              {/* Narrative Status */}
              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800/60">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
                  <span className="truncate">
                    {todaySlots.length === 0
                      ? isRTL ? "لا توجد جرعات مجدولة" : "No active doses scheduled"
                      : metrics.adherencePercentage >= 80
                      ? isRTL ? "أداء التزام ممتاز اليوم" : "Excellent Adherence Today"
                      : isRTL ? "متابعة الجدول اليومي" : "Daily Regimen in Progress"}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight break-words">
                  {isRTL
                    ? `تم تسجيل ${takenCount} من أصل ${todaySlots.length} جرعات مجدولة`
                    : `${takenCount} of ${todaySlots.length} scheduled doses logged`}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
                  {metrics.pendingCount > 0
                    ? isRTL
                      ? `تبقى لديك ${metrics.pendingCount} جرعات مطلوبة اليوم للحفاظ على استقرار خطتك العلاجية.`
                      : `You have ${metrics.pendingCount} dose${metrics.pendingCount > 1 ? "s" : ""} remaining today to maintain your therapeutic target.`
                    : isRTL
                    ? "تهانينا! لقد تناولت جميع أدويتك المجدولة لليوم في مواعيدها."
                    : "Outstanding! All scheduled doses for today have been successfully recorded."}
                </p>
              </div>
            </div>

            {/* Right: Micro-Metrics */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full lg:w-auto border-t lg:border-t-0 lg:border-l rtl:lg:border-l-0 rtl:lg:border-r border-slate-200/80 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-8 rtl:lg:pl-0 rtl:lg:pr-8">
              <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-center min-w-0">
                <span className="block text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {medications.filter((m) => m.status === "ACTIVE").length}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5 truncate">
                  {isRTL ? "أدوية نشطة" : "Active Meds"}
                </span>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-center min-w-0">
                <span className="block text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 truncate">
                  {metrics.pendingCount}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5 truncate">
                  {isRTL ? "متبقية" : "Pending"}
                </span>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-center min-w-0">
                <span className="block text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {labReports.length}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5 truncate">
                  {isRTL ? "تقارير" : "Lab Reports"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* TODAY'S REGIMEN: Chronological Timeline View */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <CalendarCheck2 className="w-5 h-5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
                {t("dashboard.upcomingDoses")}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {isRTL
                  ? "تسجيل الجرعات المتناولة والمتخطاة بلمسة واحدة سهلة."
                  : "Tap to record taken doses or document reasons for skipping."}
              </p>
            </div>
            <Link href="/dose-history" className="self-start sm:self-auto">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs font-semibold">
                {t("doseHistory.title")} <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">
              {t("common.loading")}
            </div>
          ) : todaySlots.length === 0 ? (
            <Card className="text-center py-10 sm:py-12 space-y-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                <Pill className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {t("dashboard.allCaughtUp")}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed px-4">
                {isRTL
                  ? "لا توجد لديك أي أدوية مجدولة لتناولها اليوم. يمكنك إضافة وصفة جديدة لتفعيل التذكيرات."
                  : "You don't have any active medications scheduled for today. Add a new prescription to start receiving reminders."}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 px-4">
                <Link href="/medications/new" className="w-full sm:w-auto">
                  <Button variant="primary" size="md" className="gap-2 w-full sm:w-auto">
                    + {t("medications.addNew")}
                  </Button>
                </Link>
                {!isDemoUser && (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleLoadStarterMedications}
                    isLoading={seedingLoading}
                    className="text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950 w-full sm:w-auto"
                  >
                    {isRTL ? "تحميل عينة وصفات طبية لحسابي" : "Load Clinical Starter Sample"}
                  </Button>
                )}
              </div>
            </Card>
          ) : (
            <div className="space-y-6 sm:space-y-8">
              {timelineSections.map((section) => {
                const SectionIcon = section.icon;

                return (
                  <div key={section.title} className="space-y-3">
                    {/* Cadence Section Header */}
                    <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <SectionIcon className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
                        <h3 className="font-bold text-xs sm:text-sm tracking-tight text-slate-800 dark:text-slate-200 truncate">
                          {section.title}
                        </h3>
                      </div>
                      <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium flex-shrink-0">
                        {section.badge}
                      </span>
                    </div>

                    {/* Doses in this section */}
                    <div className="grid grid-cols-1 gap-3">
                      {section.slots.map((slot) => {
                        const isTaken = slot.status === "TAKEN";
                        const isSkipped = slot.status === "SKIPPED";
                        const isPending = !isTaken && !isSkipped;
                        const medDisplayName = translateMedicationName(slot.medicationName, language);
                        const medInstructions = translateInstruction(slot.instructions, language);

                        return (
                          <div
                            key={slot.slotId}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl border transition-all duration-200 gap-4 ${
                              isTaken
                                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60"
                                : isSkipped
                                ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-900/60"
                                : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-apple"
                            }`}
                          >
                            {/* Dose Info */}
                            <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 flex-1">
                              {/* Pill Color Identity Dot */}
                              <div
                                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center text-white font-bold text-sm shadow-apple flex-shrink-0 mt-0.5"
                                style={{ backgroundColor: slot.colorTag || "#0d9488" }}
                              >
                                <Pill className="w-5 h-5" />
                              </div>

                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white break-words">
                                    {medDisplayName}
                                  </span>
                                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex-shrink-0">
                                    {slot.strength}
                                  </span>
                                  {isTaken && <Badge variant="success">{t("dashboard.taken")}</Badge>}
                                  {isSkipped && <Badge variant="warning">{t("dashboard.skipped")}</Badge>}
                                </div>

                                <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />{" "}
                                    {slot.scheduledTime}
                                  </span>
                                  <span>&bull;</span>
                                  <span>{slot.dosageQuantity}</span>
                                  {medInstructions && (
                                    <>
                                      <span>&bull;</span>
                                      <span className="italic truncate max-w-[200px] sm:max-w-sm">
                                        {medInstructions}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Tactile Action Controls - Full 44px Touch Targets */}
                            <div className="flex items-center gap-2 self-stretch sm:self-center justify-end sm:justify-start pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                              {isPending && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setSkipModalSlot(slot)}
                                    className="text-xs min-h-[44px] px-3.5 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950 flex-1 sm:flex-none"
                                    disabled={actionLoading === slot.slotId}
                                  >
                                    {t("dashboard.skipDose")}
                                  </Button>
                                  <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => handleTakeDose(slot)}
                                    isLoading={actionLoading === slot.slotId}
                                    className="text-xs min-h-[44px] px-4 gap-2 shadow-apple flex-1 sm:flex-none"
                                  >
                                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {t("dashboard.markTaken")}
                                  </Button>
                                </>
                              )}
                              {isTaken && (
                                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-100/90 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 min-h-[44px] w-full sm:w-auto">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />{" "}
                                  {t("dashboard.taken")}
                                </div>
                              )}
                              {isSkipped && (
                                <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100/90 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 min-h-[44px] w-full sm:w-auto">
                                  <XCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />{" "}
                                  {t("dashboard.skipped")}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quiet Quick Access Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <Card className="hover:border-teal-300 dark:hover:border-teal-700 transition-all">
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm sm:text-base">
                  <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />{" "}
                  {t("labReports.uploadButton")}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isRTL
                    ? "رفع تقارير التحاليل الطبية لمراجعة واستخراج النتائج بدقة."
                    : "Upload PDF or image test sheets for optical text extraction and human review."}
                </p>
              </div>
              <Link href="/lab-reports/upload" className="w-full sm:w-auto self-end sm:self-auto">
                <Button variant="outline" size="sm" className="min-h-[44px] w-full sm:w-auto">
                  {t("labReports.uploadButton")}
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover:border-teal-300 dark:hover:border-teal-700 transition-all">
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm sm:text-base">
                  <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />{" "}
                  {t("caregivers.title")}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isRTL
                    ? "منح صلاحيات اطلاع محددة لأفراد الأسرة أو طاقم التمريض لمتابعة التزامك."
                    : "Grant scoped, revocable read-only access to family members or nurses."}
                </p>
              </div>
              <Link href="/caregivers" className="w-full sm:w-auto self-end sm:self-auto">
                <Button variant="outline" size="sm" className="min-h-[44px] w-full sm:w-auto">
                  {isRTL ? "إدارة الصلاحيات" : "Manage Access"}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Skip Dose Accessible Sheet Modal */}
      <Modal
        isOpen={!!skipModalSlot}
        onClose={() => setSkipModalSlot(null)}
        title={isRTL ? "تسجيل تخطي الجرعة" : "Record Skipped Dose"}
        description={
          isRTL
            ? `تسجيل سبب تخطي جرعة ${translateMedicationName(skipModalSlot?.medicationName || "", language)} المجدولة في ${skipModalSlot?.scheduledTime}`
            : `Record reason for skipping ${skipModalSlot?.medicationName} scheduled for ${skipModalSlot?.scheduledTime}`
        }
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t("reminders.whySkip")}
            </label>
            <select
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none min-h-[44px]"
            >
              <option value="FORGOT">{isRTL ? "نسيان الجرعة في موعدها" : "Forgot to take in time"}</option>
              <option value="FASTING">{isRTL ? "صيام لتحليل طبي / مخبري" : "Fasting for medical/lab test"}</option>
              <option value="SIDE_EFFECTS">{isRTL ? "ظهور أعراض جانبية" : "Experiencing side effects"}</option>
              <option value="OUT_OF_MEDICATION">{isRTL ? "نفاد كمية الدواء" : "Prescription out of stock"}</option>
              <option value="DOCTOR_ADVISED">{isRTL ? "بتوجيه من الطبيب المعالج" : "Advised by physician to hold dose"}</option>
              <option value="OTHER">{isRTL ? "سبب آخر" : "Other reason"}</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {isRTL ? "ملاحظة شخصية (اختياري)" : "Personal Note (Optional)"}
            </label>
            <textarea
              value={skipNote}
              onChange={(e) => setSkipNote(e.target.value)}
              placeholder={isRTL ? "مثال: تم الاتفاق مع الطبيب في موعد اليوم" : "e.g. Discussed with doctor during visit"}
              rows={3}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setSkipModalSlot(null)} className="min-h-[44px] w-full sm:w-auto">
              {t("common.cancel")}
            </Button>
            <Button
              variant="warning"
              size="sm"
              onClick={handleConfirmSkip}
              isLoading={actionLoading === skipModalSlot?.slotId}
              className="min-h-[44px] px-5 w-full sm:w-auto"
            >
              {isRTL ? "تأكيد التخطي" : "Confirm Skip"}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
