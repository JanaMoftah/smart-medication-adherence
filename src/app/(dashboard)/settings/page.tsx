"use client";

import React from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, User, Shield, ArrowRight, SunMoon } from "lucide-react";
import { LightingControl } from "@/components/ui/lighting-control";

export default function SettingsHubPage() {
  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Account Preferences &amp; Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your reminders, profile timezone, and data privacy options
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link href="/settings/notifications">
            <Card className="hover:border-teal-400 transition-all cursor-pointer h-full">
              <CardContent className="pt-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">Notifications &amp; Reminders</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Configure dose reminder lead times, in-app auditory alerts, and quiet hours.
                </p>
                <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1 pt-2">
                  Configure Alerts &rarr;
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
                <h3 className="font-bold text-base text-slate-900">Caregiver Sharing</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Manage active caregiver relationships and invite new proxies.
                </p>
                <span className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1 pt-2">
                  Manage Access &rarr;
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
                <h3 className="font-bold text-base text-slate-900">Data &amp; Privacy</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Zero-PII machine learning pipeline and self-sovereign data exports.
                </p>
                <Link href="/settings/privacy" className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1 pt-2 hover:underline">
                  Privacy Center &rarr;
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Website Lighting & Illumination Control */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <SunMoon className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    Website Lighting &amp; Display Ambiance
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    Control screen illumination to optimize readability during daytime and reduce glare for evening doses.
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
