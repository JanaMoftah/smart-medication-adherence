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
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t("settings.title")}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t("settings.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link href="/settings/notifications">
            <Card className="hover:border-teal-400 transition-all cursor-pointer h-full">
              <CardContent className="pt-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">{t("settings.notificationsCardTitle")}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t("settings.notificationsCardDesc")}
                </p>
                <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1 pt-2">
                  {isRTL ? "إعداد التنبيهات ←" : "Configure Alerts →"}
                </span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/caregivers">
            <Card className="hover:border-teal-400 transition-all cursor-pointer h-full">
              <CardContent className="pt-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">{t("settings.caregiversCardTitle")}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t("settings.caregiversCardDesc")}
                </p>
                <span className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1 pt-2">
                  {isRTL ? "إدارة الصلاحيات ←" : "Manage Access →"}
                </span>
              </CardContent>
            </Card>
          </Link>

          <div className="h-full">
            <Card className="border-slate-200 h-full">
              <CardContent className="pt-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">{t("settings.privacyCardTitle")}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t("settings.privacyCardDesc")}
                </p>
                <Link href="/settings/privacy" className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1 pt-2 hover:underline">
                  {isRTL ? "مركز الخصوصية ←" : "Privacy Center →"}
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Language Selection Card */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Languages className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    {isRTL ? "لغة المنصة (Language)" : "Platform Interface Language"}
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    {isRTL
                      ? "التبديل بين اللغتين العربية والإنجليزية مع دعم كامل لاتجاه النص (RTL/LTR)"
                      : "Switch between English and Arabic with full Right-to-Left (RTL) support."}
                  </p>
                </div>
              </div>
              <LanguageToggle variant="pill" />
            </div>
          </CardHeader>
        </Card>

        {/* Website Lighting & Illumination Control */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <SunMoon className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    {t("settings.lightingCardTitle")}
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    {t("settings.lightingCardDesc")}
                  </p>
                </div>
              </div>
              <LightingControl variant="full" />
            </div>
          </CardHeader>
        </Card>
      </div>
    </DashboardLayout>
  );
}
