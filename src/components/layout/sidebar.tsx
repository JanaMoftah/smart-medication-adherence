"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Pill,
  CalendarDays,
  History,
  FileText,
  LineChart,
  Users,
  Settings,
  HeartPulse,
  ShieldCheck,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";

interface NavItem {
  key: string;
  href: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { key: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "nav.medications", href: "/medications", icon: Pill },
  { key: "nav.schedules", href: "/schedules", icon: CalendarDays },
  { key: "nav.doseHistory", href: "/dose-history", icon: History },
  { key: "nav.labReports", href: "/lab-reports", icon: FileText },
  { key: "nav.labTrends", href: "/lab-results/trends", icon: LineChart },
  { key: "nav.caregivers", href: "/caregivers", icon: Users },
  { key: "nav.settings", href: "/settings", icon: Settings },
];

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const { profile, isDemoUser, exitDemoMode } = useAuth();
  const { t, isRTL } = useLanguage();

  return (
    <aside
      className={clsx(
        "flex flex-col w-64 bg-slate-900 text-white min-h-screen border-r rtl:border-r-0 rtl:border-l border-slate-800",
        className
      )}
      aria-label="Primary Navigation"
    >
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-teal-500 text-slate-950 font-bold shadow-md">
          <HeartPulse className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-base leading-tight tracking-tight text-white">
            {t("common.appName")}
          </h1>
          <p className="text-xs text-teal-300 font-medium">{t("common.appTagline")}</p>
        </div>
      </div>

      {/* Demo Persona Indicator if active */}
      {isDemoUser && (
        <div className="mx-3 mt-3 p-3 rounded-xl bg-amber-950/80 border border-amber-700/60 flex flex-col gap-2 text-xs text-amber-200">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{isRTL ? "وضع التجربة التوضيحية" : "Demo Preview Sandbox"}</span>
          </div>
          <p className="text-[11px] text-amber-200/80 leading-snug">
            {isRTL
              ? "أنت تتصفح بيانات تجريبية غير متصلة بحسابك الحقيقي."
              : "You are previewing sample data. Not saved to your cloud account."}
          </p>
          <button
            onClick={() => {
              exitDemoMode();
              window.location.href = "/login";
            }}
            className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs text-center transition-colors shadow-sm"
          >
            {isRTL ? "الخروج وتسجيل الدخول" : "Exit Demo & Sign In"}
          </button>
        </div>
      )}

      {/* Nav List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const label = t(item.key);

          return (
            <Link
              key={item.key}
              href={item.href}
              className={clsx(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]",
                isActive
                  ? "bg-teal-600 text-white shadow-sm font-semibold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Regulatory & Privacy Note */}
      <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 leading-normal">
        <p className="font-semibold text-slate-300 mb-0.5">
          {isRTL ? "منصة تنظيم ومتابعة" : "Non-Diagnostic Platform"}
        </p>
        <p>
          {isRTL
            ? "لتنظيم الأدوية وتتبع الالتزام فقط. لا تغير وصفاتك دون موافقة طبيبك."
            : "For tracking & adherence organization only. Never alter prescriptions without doctor approval."}
        </p>
      </div>
    </aside>
  );
}
