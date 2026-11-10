"use client";

import React from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, User, Shield, ArrowRight, SunMoon, Languages } from "lucide-react";
import { LightingControl } from "@/components/ui/lighting-control";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { useLanguage } from "@/lib/i18n/language-context";

export default function SettingsHubPage() {
  const { t, isRTL } = useLanguage();

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 w-full min-w-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
            {t("settings.title")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
            {t("settings.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <Link href="/settings/notifications" className="block h-full">
            <Card className="hover:border-teal-400 dark:hover:border-teal-600 transition-all cursor-pointer h-full shadow-apple">
              <CardContent className="space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center flex-shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{t("settings.notificationsCardTitle")}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t("settings.notificationsCardDesc")}
                </p>
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1 pt-2">
                  {isRTL ? "إعداد التنبيهات ←" : "Configure Alerts →"}
                </span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/caregivers" className="block h-full">
            <Card className="hover:border-teal-400 dark:hover:border-teal-600 transition-all cursor-pointer h-full shadow-apple">
              <CardContent className="space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{t("settings.caregiversCardTitle")}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t("settings.caregiversCardDesc")}
                </p>
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-400 inline-flex items-center gap-1 pt-2">
                  {isRTL ? "إدارة الصلاحيات ←" : "Manage Access →"}
                </span>
              </CardContent>
            </Card>
          </Link>

          <div className="h-full">
            <Card className="border-slate-200/80 dark:border-slate-800 h-full shadow-apple">
              <CardContent className="space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{t("settings.privacyCardTitle")}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t("settings.privacyCardDesc")}
                </p>
                <Link href="/settings/privacy" className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1 pt-2 hover:underline">
                  {isRTL ? "مركز الخصوصية ←" : "Privacy Center →"}
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Language Selection Card */}
        <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card">
          <CardHeader className="p-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center flex-shrink-0">
                  <Languages className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="text-base font-bold text-slate-900 dark:text-white break-words">
                    {isRTL ? "لغة المنصة (Language)" : "Platform Interface Language"}
                  </CardTitle>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {isRTL
                      ? "التبديل بين اللغتين العربية والإنجليزية مع دعم كامل لاتجاه النص (RTL/LTR)"
                      : "Switch between English and Arabic with full Right-to-Left (RTL) support."}
                  </p>
                </div>
              </div>
              <div className="self-start sm:self-auto flex-shrink-0">
                <LanguageToggle variant="pill" />
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Website Lighting & Illumination Control */}
        <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card">
          <CardHeader className="p-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
                  <SunMoon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="text-base font-bold text-slate-900 dark:text-white break-words">
                    {t("settings.lightingCardTitle")}
                  </CardTitle>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {t("settings.lightingCardDesc")}
                  </p>
                </div>
              </div>
              <div className="self-start sm:self-auto flex-shrink-0">
                <LightingControl variant="full" />
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>
    </DashboardLayout>
  );
}
