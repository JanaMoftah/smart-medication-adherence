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

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {isRTL
                ? `مرحباً بك، ${profile?.displayName?.split(" ")[0] || "المريض"}`
                : `Good day, ${profile?.displayName?.split(" ")[0] || "Patient"}`}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isRTL
                ? `إليك جدول أدويتك ومؤشراتك الصحية المجدولة لليوم، `
                : `Here is your scheduled medication and health overview for today, `}
              <span className="font-semibold text-slate-700">{todayStr}</span>.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/medications/new">
              <Button variant="primary" size="sm" className="gap-2">
                <Pill className="w-4 h-4" /> {t("medications.addNew")}
              </Button>
            </Link>
          </div>
        </div>

        {/* Real-time Dose Reminder Alert Banner */}
        <ActiveReminderAlert slots={todaySlots} onTakeDose={handleTakeDose} />

        {/* Pending Lab Extraction Banner Alert if any */}
        {pendingLabReviews.length > 0 && (
          <Alert
            variant="warning"
            title={isRTL ? "تحليل مخبري بانتظار المراجعة" : "Laboratory Extraction Ready for Review"}
          >
            {isRTL
              ? `لديك ${pendingLabReviews.length} تقرير مخبري بانتظار مراجعتك وتأكيدك. `
              : `You have ${pendingLabReviews.length} diagnostic laboratory report waiting for your confirmation. `}
            <Link
              href={`/lab-reports/${pendingLabReviews[0].id}`}
              className="font-bold underline ml-1 rtl:mr-1 hover:text-amber-950"
            >
              {isRTL ? "مراجعة المؤشرات المستخرجة الآن ←" : "Review extracted biomarkers now →"}
            </Link>
          </Alert>
        )}

        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t("dashboard.adherenceRate")}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {metrics.adherencePercentage}%
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isRTL
                    ? `تم تناول ${takenCount} من أصل ${todaySlots.length} جرعات`
                    : `${takenCount} of ${todaySlots.length} doses taken`}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t("dashboard.activePrescriptions")}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {medications.filter((m) => m.status === "ACTIVE").length}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isRTL ? "ضمن الجدول اليومي النشط" : "In active daily regimen"}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Pill className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {isRTL ? "الجرعات المتبقية اليوم" : "Pending Doses"}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {metrics.pendingCount}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isRTL ? "متبقية لليوم" : "Remaining for today"}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t("labReports.title")}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {labReports.length}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isRTL ? "مستندات التحاليل المسجلة" : "Logged lab documents"}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Today's Schedule Card */}
        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck2 className="w-5 h-5 text-teal-700" />
                {t("dashboard.upcomingDoses")}
              </CardTitle>
              <p className="text-sm text-slate-500 mt-0.5">
                {isRTL
                  ? "تسجيل ما إذا كنت قد تناولت الجرعات المحددة أو تخطيتها"
                  : "Record whether you took or skipped scheduled doses"}
              </p>
            </div>
            <Link href="/dose-history">
              <Button variant="ghost" size="sm" className="text-xs text-slate-600 gap-1">
                {t("doseHistory.title")} <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="pt-6">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400">{t("common.loading")}</div>
            ) : todaySlots.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                  <Pill className="w-6 h-6" />
                </div>
                <h4 className="text-base font-semibold text-slate-800">
                  {t("dashboard.allCaughtUp")}
                </h4>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  {isRTL
                    ? "لا توجد لديك أي أدوية مجدولة لتناولها اليوم. يمكنك إضافة وصفة جديدة لتفعيل التذكيرات."
                    : "You don't have any active medications scheduled for today. Add a new prescription to start receiving reminders."}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <Link href="/medications/new">
                    <Button variant="primary" size="sm" className="gap-2">
                      + {t("medications.addNew")}
                    </Button>
                  </Link>
                  {!isDemoUser && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLoadStarterMedications}
                      isLoading={seedingLoading}
                      className="text-xs text-teal-800 border-teal-300 hover:bg-teal-50"
                    >
                      {isRTL ? "تحميل عينة وصفات طبية لحسابي" : "Load Clinical Starter Sample"}
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {todaySlots.map((slot) => {
                  const isTaken = slot.status === "TAKEN";
                  const isSkipped = slot.status === "SKIPPED";
                  const isPending = !isTaken && !isSkipped;
                  const medDisplayName = translateMedicationName(slot.medicationName, language);
                  const medInstructions = translateInstruction(slot.instructions, language);

                  return (
                    <div
                      key={slot.slotId}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all ${
                        isTaken
                          ? "bg-emerald-50/60 border-emerald-200"
                          : isSkipped
                          ? "bg-amber-50/60 border-amber-200"
                          : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                      }`}
                    >
                      {/* Left: Med Details */}
                      <div className="flex items-start gap-3.5">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-xs flex-shrink-0 mt-0.5"
                          style={{ backgroundColor: slot.colorTag }}
                        >
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-slate-900">
                              {medDisplayName}
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {slot.strength}
                            </span>
                            {isTaken && <Badge variant="success">{t("dashboard.taken")}</Badge>}
                            {isSkipped && <Badge variant="warning">{t("dashboard.skipped")}</Badge>}
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                              <Clock className="w-3.5 h-3.5 text-slate-400" /> {slot.scheduledTime}
                            </span>
                            <span>&bull;</span>
                            <span>{slot.dosageQuantity}</span>
                            {medInstructions && (
                              <>
                                <span>&bull;</span>
                                <span className="text-slate-600 italic truncate max-w-xs">
                                  {medInstructions}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Right: Quick Actions */}
                      <div className="mt-4 sm:mt-0 flex items-center gap-2 self-end sm:self-center">
                        {isPending && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSkipModalSlot(slot)}
                              className="text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                              disabled={actionLoading === slot.slotId}
                            >
                              {t("dashboard.skipDose")}
                            </Button>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => handleTakeDose(slot)}
                              isLoading={actionLoading === slot.slotId}
                              className="text-xs gap-1.5 shadow-xs"
                            >
                              <CheckCircle2 className="w-4 h-4" /> {t("dashboard.markTaken")}
                            </Button>
                          </>
                        )}
                        {isTaken && (
                          <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-100/80">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {t("dashboard.taken")}
                          </div>
                        )}
                        {isSkipped && (
                          <div className="text-xs font-semibold text-amber-800 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100/80">
                            <XCircle className="w-4 h-4 text-amber-600" /> {t("dashboard.skipped")}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Links Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="hover:border-teal-300 transition-all">
            <CardContent className="pt-5 flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-600" /> {t("labReports.uploadButton")}
                </h4>
                <p className="text-xs text-slate-500">
                  {isRTL
                    ? "رفع تقارير التحاليل الطبية بصيغة PDF أو صورة لمراجعة واستخراج النتائج."
                    : "Upload PDF or image test sheets for optical text extraction and human review."}
                </p>
              </div>
              <Link href="/lab-reports/upload">
                <Button variant="outline" size="sm">
                  {t("labReports.uploadButton")}
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover:border-teal-300 transition-all">
            <CardContent className="pt-5 flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" /> {t("caregivers.title")}
                </h4>
                <p className="text-xs text-slate-500">
                  {isRTL
                    ? "منح صلاحيات اطلاع محددة لأفراد الأسرة أو طاقم التمريض لمتابعة التزامك."
                    : "Grant scoped, revocable read-only access to family members or nurses."}
                </p>
              </div>
              <Link href="/caregivers">
                <Button variant="outline" size="sm">
                  {isRTL ? "إدارة الصلاحيات" : "Manage Access"}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Skip Dose Modal */}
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
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              {t("reminders.whySkip")}
            </label>
            <select
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none min-h-[44px]"
            >
              <option value="FORGOT">{isRTL ? "نسيان الجرعة في موعدها" : "Forgot to take in time"}</option>
              <option value="FASTING">{isRTL ? "صيام لتحليل طبي / مخبري" : "Fasting for medical/lab test"}</option>
              <option value="SIDE_EFFECTS">{isRTL ? "ظهور أعراض جانبية" : "Experiencing side effects"}</option>
              <option value="OUT_OF_MEDICATION">{isRTL ? "نفاد كمية الدواء" : "Prescription out of stock"}</option>
              <option value="DOCTOR_ADVISED">{isRTL ? "بتوجيه من الطبيب المعالج" : "Advised by physician to hold dose"}</option>
              <option value="OTHER">{isRTL ? "سبب آخر" : "Other reason"}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              {isRTL ? "ملاحظة شخصية (اختياري)" : "Personal Note (Optional)"}
            </label>
            <textarea
              value={skipNote}
              onChange={(e) => setSkipNote(e.target.value)}
              placeholder={isRTL ? "مثال: تم الاتفاق مع الطبيب في موعد الساعة 2" : "e.g. Discussed with doctor at 2pm visit"}
              rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={() => setSkipModalSlot(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="warning"
              size="sm"
              onClick={handleConfirmSkip}
              isLoading={actionLoading === skipModalSlot?.slotId}
            >
              {isRTL ? "تأكيد التخطي" : "Confirm Skip"}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
