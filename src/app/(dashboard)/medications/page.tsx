"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Pill,
  Plus,
  Search,
  Calendar,
  Clock,
  Archive,
  RefreshCw,
} from "lucide-react";
import { Medication, MedicationSchedule } from "@/types";
import { getMedications, getSchedules, updateMedicationStatus } from "@/features/medications/actions";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName, translateInstruction } from "@/lib/i18n/translations";

export default function MedicationsPage() {
  const { profile } = useAuth();
  const { t, language, isRTL } = useLanguage();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "ARCHIVED">("ACTIVE");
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

  const handleToggleArchive = async (med: Medication) => {
    if (!profile?.uid) return;
    const newStatus = med.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    await updateMedicationStatus(profile.uid, med.id, newStatus);
    await loadData(profile.uid);
  };

  const filteredMeds = medications.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.strength.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      filterStatus === "ALL" || m.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              {t("medications.title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t("medications.subtitle")}
            </p>
          </div>

          <Link href="/medications/new" className="w-full sm:w-auto">
            <Button variant="primary" size="md" className="gap-2 shadow-apple font-semibold w-full sm:w-auto min-h-[44px]">
              <Plus className="w-5 h-5 flex-shrink-0" /> {t("medications.addNew")}
            </Button>
          </Link>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-apple">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRTL ? "البحث بالاسم أو التركيز..." : "Search medication name or strength..."}
              className="w-full pl-10 rtl:pl-4 rtl:pr-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none min-h-[44px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 self-stretch sm:self-auto text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">{t("common.filter")}:</span>
            {(["ACTIVE", "ARCHIVED", "ALL"] as const).map((status) => {
              const label =
                status === "ACTIVE"
                  ? (isRTL ? "النشطة" : "Active")
                  : status === "ARCHIVED"
                  ? (isRTL ? "المؤرشفة" : "Archived")
                  : (isRTL ? "الكل" : "All");

              return (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-3 py-2 rounded-xl font-medium transition-all active:scale-95 min-h-[38px] ${
                    filterStatus === status
                      ? "bg-teal-700 text-white shadow-apple font-semibold dark:bg-teal-600"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Medications Grid */}
        {loading ? (
          <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">{t("common.loading")}</div>
        ) : filteredMeds.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 sm:p-12 text-center space-y-3 shadow-apple-card">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <Pill className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{t("medications.noMedsFound")}</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed px-4">
              {searchQuery
                ? (isRTL ? `لم يتم العثور على أدوية مطابقة للبحث "${searchQuery}".` : `No medications match the search "${searchQuery}".`)
                : t("medications.startAdding")}
            </p>
            <Link href="/medications/new" className="inline-block pt-2">
              <Button variant="primary" size="md">
                + {t("medications.addNew")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredMeds.map((med) => {
              const medSchedules = schedules.filter((s) => s.medicationId === med.id);
              const medDisplayName = translateMedicationName(med.name, language);
              const medInstructions = translateInstruction(med.instructions, language);

              return (
                <Card
                  key={med.id}
                  className="flex flex-col justify-between border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-apple p-0 overflow-hidden"
                >
                  <CardContent className="p-4 sm:p-5 space-y-4">
                    {/* Header Pill */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold shadow-apple flex-shrink-0"
                          style={{ backgroundColor: med.colorTag || "#0f766e" }}
                        >
                          <Pill className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-tight break-words">
                            {medDisplayName}
                          </h3>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 inline-block mt-0.5">
                            {med.strength} &bull; {med.form}
                          </span>
                        </div>
                      </div>

                      <Badge variant={med.status === "ACTIVE" ? "success" : "default"} className="flex-shrink-0">
                        {med.status === "ACTIVE" ? (isRTL ? "نشط" : "Active") : (isRTL ? "مؤرشف" : "Archived")}
                      </Badge>
                    </div>

                    {/* Prescribed Instructions */}
                    {medInstructions && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                        <span className="font-bold text-slate-900 dark:text-slate-100 block mb-0.5">
                          {t("medications.instructions")}:
                        </span>
                        {medInstructions}
                      </div>
                    )}

                    {/* Schedule times */}
                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                        <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
                        <span>{isRTL ? "مواعيد الجرعات المجدولة:" : "Scheduled Cadence:"}</span>
                      </div>
                      {medSchedules.length > 0 ? (
                        <div className="pl-5 rtl:pl-0 rtl:pr-5 text-slate-600 dark:text-slate-400 space-y-0.5 break-words">
                          {medSchedules.map((s) => (
                            <div key={s.id}>
                              {s.frequencyType}: {s.doseTimes.join(", ")} ({s.dosageQuantity})
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="pl-5 rtl:pl-0 rtl:pr-5 text-slate-400 dark:text-slate-500 italic">
                          {isRTL ? "لا توجد مواعيد ثابتة (عند اللزوم / PRN)" : "No scheduled times set (As needed / PRN)"}
                        </p>
                      )}
                    </div>

                    {/* Dates & Doctor info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 flex-shrink-0" /> {isRTL ? `بدأ: ${med.startDate}` : `Started: ${med.startDate}`}
                      </span>
                      {med.prescribedBy && <span className="truncate max-w-[140px]">{med.prescribedBy}</span>}
                    </div>
                  </CardContent>

                  {/* Card Action Footer - Full 44px Touch Targets */}
                  <div className="px-4 py-3 bg-slate-50/80 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <button
                      onClick={() => handleToggleArchive(med)}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium flex items-center gap-1.5 min-h-[44px] min-w-[44px]"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      {med.status === "ACTIVE"
                        ? (isRTL ? "أرشفة" : "Archive")
                        : (isRTL ? "استعادة" : "Unarchive")}
                    </button>
                    <Link
                      href={`/medications/new?edit=${med.id}`}
                      className="text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-300 font-semibold min-h-[44px] flex items-center"
                    >
                      {isRTL ? "تعديل التفاصيل ←" : "Edit Details →"}
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
