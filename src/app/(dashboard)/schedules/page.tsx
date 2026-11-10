"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, Pill, Plus } from "lucide-react";
import { Medication, MedicationSchedule } from "@/types";
import { getMedications, getSchedules } from "@/features/medications/actions";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName } from "@/lib/i18n/translations";

export default function SchedulesPage() {
  const { profile } = useAuth();
  const { t, language, isRTL } = useLanguage();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.uid) {
      loadData(profile.uid);
    }
  }, [profile]);

  const loadData = async (uid: string) => {
    setLoading(true);
    try {
      const [meds, scheds] = await Promise.all([
        getMedications(uid),
        getSchedules(uid),
      ]);
      setMedications(meds);
      setSchedules(scheds);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              {t("schedules.title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t("schedules.subtitle")}
            </p>
          </div>

          <Link href="/medications/new" className="w-full sm:w-auto">
            <Button variant="primary" size="md" className="gap-2 font-semibold shadow-apple w-full sm:w-auto min-h-[44px]">
              <Plus className="w-5 h-5 flex-shrink-0" /> {t("medications.addNew")}
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">{t("common.loading")}</div>
        ) : schedules.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 sm:p-12 text-center space-y-3 shadow-apple-card">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <CalendarDays className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isRTL ? "لم يتم ضبط جداول أدوية بعد" : "No Schedules Configured"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed px-4">
              {isRTL
                ? "أضف أدويتك وحدد أوقات تناولها اليومية لإنشاء خانات التذكيرات التلقائية."
                : "Add your medications and choose their times of day to generate scheduled reminder slots."}
            </p>
            <Link href="/medications/new" className="inline-block pt-2">
              <Button variant="primary" size="md">
                {isRTL ? "+ إنشاء أول جدول زمني" : "Create First Schedule"}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {schedules.map((sched) => {
              const med = medications.find((m) => m.id === sched.medicationId);
              const medName = med?.name || sched.medicationName || "Medication";
              const medDisplayName = translateMedicationName(medName, language);

              return (
                <Card key={sched.id} className="border-slate-200/80 dark:border-slate-800 shadow-apple p-4 sm:p-5">
                  <CardContent className="p-0 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold shadow-apple flex-shrink-0"
                          style={{ backgroundColor: med?.colorTag || "#0f766e" }}
                        >
                          <Pill className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white break-words">
                            {medDisplayName}
                          </h3>
                          <span className="text-xs text-slate-500 dark:text-slate-400 block truncate">
                            {med?.strength} &bull; {sched.dosageQuantity}
                          </span>
                        </div>
                      </div>

                      <Badge variant="success" className="flex-shrink-0">{isRTL ? "نشط" : "Active"}</Badge>
                    </div>

                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">{isRTL ? "نوع التكرار:" : "Cadence Type:"}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{sched.frequencyType}</span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-t border-slate-100 dark:border-slate-800/80 pt-1.5">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">{isRTL ? "مواعيد الجرعات اليومية:" : "Daily Dose Times:"}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 flex-wrap">
                          <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
                          {sched.doseTimes.join(", ")}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 dark:border-slate-800/80 pt-1.5">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">{isRTL ? "المنطقة الزمنية:" : "Time Zone:"}</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">{sched.timeZone || "UTC"}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
