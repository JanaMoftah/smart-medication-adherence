"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { User, ArrowLeft, Globe, Phone } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Toronto",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Dubai",
  "Australia/Sydney",
  "UTC",
];

export default function ProfileSettingsPage() {
  const { profile } = useAuth();
  const { t, isRTL } = useLanguage();

  const [displayName, setDisplayName] = useState(profile?.displayName || "Eleanor Vance");
  const [timeZone, setTimeZone] = useState(profile?.timeZone || "America/New_York");
  const [emergencyContact, setEmergencyContact] = useState("Sarah Miller (Daughter)");
  const [emergencyPhone, setEmergencyPhone] = useState("(555) 234-8901");
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 min-h-[44px] py-2"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {t("common.back")}
        </Link>

        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-teal-600" />
              {t("settings.profileTitle")}
            </CardTitle>
            <p className="text-sm text-slate-500">
              {isRTL ? "إدارة معلومات الهوية الشخصية، المنطقة الزمنية السريرية، وجهات الاتصال للطوارئ" : "Manage your personal identification details, clinical timezone, and emergency contacts"}
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            {saved && (
              <Alert variant="success" className="mb-6">
                {t("settings.profileSaved")}
              </Alert>
            )}

            <form onSubmit={handleSave} className="space-y-5">
              <Input
                label={t("settings.displayNameLabel")}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-800">
                  {isRTL ? "البريد الإلكتروني المسجل (للقراءة فقط)" : "Registered Email Address (Read-Only)"}
                </label>
                <input
                  type="email"
                  value={profile?.email || "patient@example.com"}
                  disabled
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 shadow-sm cursor-not-allowed min-h-[44px]"
                />
              </div>

              {/* Timezone Selector */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-800 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-teal-600" />
                  {t("settings.timeZoneLabel")}
                </label>
                <select
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none min-h-[44px]"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  {isRTL ? "تُحسب جميع تذكيرات الجرعات وخانات الجداول استناداً إلى هذه المنطقة الزمنية." : "All daily dose reminders and schedule slots are evaluated against this wall-clock timezone."}
                </p>
              </div>

              {/* Emergency Contact */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <span className="font-semibold text-sm text-slate-900 block flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-teal-600" /> {isRTL ? "جهة الاتصال في حالات الطوارئ" : "Emergency Contact"}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={isRTL ? "اسم جهة الاتصال والصلة" : "Contact Name & Relationship"}
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                  />
                  <Input
                    label={isRTL ? "رقم هاتف الطوارئ" : "Contact Phone Number"}
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" variant="primary" className="w-full sm:w-auto min-h-[44px]">
                  {t("common.save")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
