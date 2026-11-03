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
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t("medications.title")}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t("medications.subtitle")}
            </p>
          </div>

          <Link href="/medications/new">
            <Button variant="primary" size="md" className="gap-2 shadow-sm font-semibold">
              <Plus className="w-5 h-5" /> {t("medications.addNew")}
            </Button>
          </Link>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRTL ? "البحث بالاسم أو التركيز..." : "Search medication name or strength..."}
              className="w-full pl-10 rtl:pl-4 rtl:pr-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
            <span className="text-slate-500 font-medium">{t("common.filter")}:</span>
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
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    filterStatus === status
                      ? "bg-teal-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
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
          <div className="py-12 text-center text-slate-400">{t("common.loading")}</div>
        ) : filteredMeds.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <Pill className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">{t("medications.noMedsFound")}</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              {searchQuery
                ? (isRTL ? `لم يتم العثور على أدوية مطابقة للبحث "${searchQuery}".` : `No medications match the search "${searchQuery}".`)
                : t("medications.startAdding")}
            </p>
            <Link href="/medications/new">
              <Button variant="primary" size="sm" className="mt-2">
                + {t("medications.addNew")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMeds.map((med) => {
              const medSchedules = schedules.filter((s) => s.medicationId === med.id);
              const medDisplayName = translateMedicationName(med.name, language);
              const medInstructions = translateInstruction(med.instructions, language);

              return (
                <Card
                  key={med.id}
                  className="flex flex-col justify-between border-slate-200 hover:border-slate-300 transition-all shadow-xs"
                >
                  <CardContent className="pt-5 space-y-4">
                    {/* Header Pill */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-xs flex-shrink-0"
                          style={{ backgroundColor: med.colorTag || "#0f766e" }}
                        >
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-base text-slate-900 leading-tight">
                            {medDisplayName}
                          </h3>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {med.strength} &bull; {med.form}
                          </span>
                        </div>
                      </div>

                      <Badge variant={med.status === "ACTIVE" ? "success" : "default"}>
                        {med.status === "ACTIVE" ? (isRTL ? "نشط" : "Active") : (isRTL ? "مؤرشف" : "Archived")}
                      </Badge>
                    </div>

                    {/* Prescribed Instructions */}
                    {medInstructions && (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                        <span className="font-semibold text-slate-900 block mb-0.5">
                          {t("medications.instructions")}:
                        </span>
                        {medInstructions}
                      </div>
                    )}

                    {/* Schedule times */}
                    <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <Clock className="w-3.5 h-3.5 text-teal-600" />
                        <span>{isRTL ? "مواعيد الجرعات المجدولة:" : "Scheduled Cadence:"}</span>
                      </div>
                      {medSchedules.length > 0 ? (
                        <div className="pl-5 rtl:pl-0 rtl:pr-5 text-slate-600">
                          {medSchedules.map((s) => (
                            <div key={s.id}>
                              {s.frequencyType}: {s.doseTimes.join(", ")} ({s.dosageQuantity})
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="pl-5 rtl:pl-0 rtl:pr-5 text-slate-400 italic">
                          {isRTL ? "لا توجد مواعيد ثابتة (عند اللزوم / PRN)" : "No scheduled times set (As needed / PRN)"}
                        </p>
                      )}
                    </div>

                    {/* Dates & Doctor info */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 pt-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {isRTL ? `بدأ: ${med.startDate}` : `Started: ${med.startDate}`}
                      </span>
                      {med.prescribedBy && <span>{med.prescribedBy}</span>}
                    </div>
                  </CardContent>

                  {/* Card Action Footer */}
                  <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 rounded-b-xl flex items-center justify-between text-xs">
                    <button
                      onClick={() => handleToggleArchive(med)}
                      className="text-slate-500 hover:text-slate-800 font-medium flex items-center gap-1"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      {med.status === "ACTIVE"
                        ? (isRTL ? "أرشفة" : "Archive")
                        : (isRTL ? "استعادة" : "Unarchive")}
                    </button>
                    <Link
                      href={`/medications/new?edit=${med.id}`}
                      className="text-teal-700 hover:text-teal-900 font-medium"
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
