"use client";

import React from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, User, Shield, ArrowRight } from "lucide-react";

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
                <span className="text-xs font-semibold text-slate-400 block pt-2">
                  Strict Zero-Trust Architecture
                </span>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
