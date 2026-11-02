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

export default function SchedulesPage() {
  const { profile } = useAuth();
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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Medication Schedules &amp; Regimens
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review recurring dosing frequencies, reminder windows, and interval rules
            </p>
          </div>

          <Link href="/medications/new">
            <Button variant="primary" size="sm" className="gap-2">
              <Plus className="w-4 h-4" /> Add Regimen
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">Loading schedules...</div>
        ) : schedules.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <CalendarDays className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No Schedules Configured</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              Add your medications and choose their times of day to generate scheduled reminder slots.
            </p>
            <Link href="/medications/new">
              <Button variant="primary" size="sm" className="mt-2">
                Create First Schedule
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {schedules.map((sched) => {
              const med = medications.find((m) => m.id === sched.medicationId);

              return (
                <Card key={sched.id} className="border-slate-200 shadow-xs">
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-xs flex-shrink-0"
                          style={{ backgroundColor: med?.colorTag || "#0f766e" }}
                        >
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-base text-slate-900">
                            {med?.name || sched.medicationName || "Medication"}
                          </h3>
                          <span className="text-xs text-slate-500">
                            {med?.strength} &bull; {sched.dosageQuantity}
                          </span>
                        </div>
                      </div>

                      <Badge variant="success">Active</Badge>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Cadence Type:</span>
                        <span className="font-semibold text-slate-800">{sched.frequencyType}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Daily Dose Times:</span>
                        <span className="font-semibold text-slate-800 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-teal-600" />
                          {sched.doseTimes.join(", ")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Time Zone:</span>
                        <span className="text-slate-700">{sched.timeZone || "UTC"}</span>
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
