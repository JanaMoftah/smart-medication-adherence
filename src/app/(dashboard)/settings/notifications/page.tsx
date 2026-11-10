"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Bell, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function NotificationSettingsPage() {
  const [enableInApp, setEnableInApp] = useState(true);
  const [enableWebPush, setEnableWebPush] = useState(false);
  const [leadMinutes, setLeadMinutes] = useState(0);
  const [quietHoursStart, setQuietHoursStart] = useState("22:00");
  const [quietHoursEnd, setQuietHoursEnd] = useState("07:00");
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 w-full min-w-0">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to Settings
        </Link>

        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
              Medication Reminder Preferences
            </CardTitle>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Customize how and when you receive reminders for scheduled doses
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            {saved && (
              <Alert variant="success" className="mb-6">
                Your reminder preferences have been saved successfully.
              </Alert>
            )}

            <form onSubmit={handleSave} className="space-y-6">
              {/* In-App Alerts */}
              <div className="flex items-start justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 gap-3">
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white block">
                    In-App Visual &amp; Auditory Alerts
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-relaxed">
                    Display alert banners and audio chimes when viewing the web application.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={enableInApp}
                  onChange={(e) => setEnableInApp(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-5 h-5 mt-1 cursor-pointer flex-shrink-0"
                />
              </div>

              {/* Web Push */}
              <div className="flex items-start justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 gap-3">
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white block">
                    Browser Web Push Notifications
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-relaxed">
                    Receive desktop or mobile notifications even when the browser tab is in background.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={enableWebPush}
                  onChange={(e) => setEnableWebPush(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-5 h-5 mt-1 cursor-pointer flex-shrink-0"
                />
              </div>

              {/* Lead Minutes */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Reminder Lead Time
                </label>
                <select
                  value={leadMinutes}
                  onChange={(e) => setLeadMinutes(parseInt(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-apple focus:border-teal-600 focus:outline-none min-h-[44px]"
                >
                  <option value={0}>At scheduled dose time (0 minutes prior)</option>
                  <option value={5}>5 minutes prior</option>
                  <option value={10}>10 minutes prior</option>
                  <option value={15}>15 minutes prior</option>
                </select>
              </div>

              {/* Quiet Hours */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <span className="font-bold text-sm text-slate-900 dark:text-white block">
                    Do-Not-Disturb Quiet Hours
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-relaxed">
                    Mute auditory chimes during sleep intervals
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quiet Hours Start</label>
                    <input
                      type="time"
                      value={quietHoursStart}
                      onChange={(e) => setQuietHoursStart(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quiet Hours End</label>
                    <input
                      type="time"
                      value={quietHoursEnd}
                      onChange={(e) => setQuietHoursEnd(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" variant="primary" className="w-full sm:w-auto min-h-[44px]">
                  Save Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
