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

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { isDemoUser, exitDemoMode } = useAuth();
  const { t, isRTL } = useLanguage();

  return (
    <aside
      className={clsx(
        "flex flex-col w-64 max-w-[85vw] bg-slate-950 text-slate-100 min-h-screen border-r rtl:border-r-0 rtl:border-l border-slate-800/80 shadow-apple select-none overflow-y-auto",
        className
      )}
      aria-label="Primary Navigation"
    >
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800/60 flex-shrink-0">
        <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-teal-600 text-white font-bold shadow-apple flex-shrink-0">
          <HeartPulse className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-bold text-base leading-tight tracking-tight text-white truncate">
            {t("common.appName")}
          </h1>
          <p className="text-xs text-teal-400 font-medium tracking-wide truncate">
            {t("common.appTagline")}
          </p>
        </div>
      </div>

      {/* Demo Persona Indicator if active */}
      {isDemoUser && (
        <div className="mx-3 mt-3 p-3 rounded-2xl bg-amber-950/60 border border-amber-600/40 flex flex-col gap-2 text-xs text-amber-200 flex-shrink-0">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{isRTL ? "وضع التجربة التوضيحية" : "Demo Preview Mode"}</span>
          </div>
          <p className="text-[11px] text-amber-200/80 leading-snug">
            {isRTL
              ? "بيانات افتراضية غير متصلة بحسابك السحابي."
              : "Browsing sample data in guest sandbox."}
          </p>
          <button
            onClick={() => {
              exitDemoMode();
              window.location.href = "/login";
            }}
            className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs text-center transition-transform active:scale-[0.98] min-h-[44px]"
          >
            {isRTL ? "الخروج وتسجيل الدخول" : "Exit Demo & Sign In"}
          </button>
        </div>
      )}

      {/* Nav List - Apple HIG Spacing & 44pt Touch Targets */}
      <nav className="flex-1 px-3 py-4 space-y-1.5">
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
              onClick={() => onNavigate?.()}
              className={clsx(
                "flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 min-h-[44px] active:scale-[0.99]",
                isActive
                  ? "bg-teal-600 text-white shadow-apple font-semibold"
                  : "text-slate-300 hover:bg-slate-900/80 hover:text-white"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                className={clsx(
                  "w-5 h-5 flex-shrink-0 transition-colors",
                  isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200"
                )}
              />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footnote Compliance Statement */}
      <div className="p-4 border-t border-slate-800/60 text-[11px] text-slate-400 leading-relaxed flex-shrink-0">
        <p className="font-semibold text-slate-300 mb-0.5">
          {isRTL ? "منصة تنظيم ومتابعة" : "Non-Diagnostic Companion"}
        </p>
        <p className="opacity-80">
          {isRTL
            ? "لتنظيم وتذكير الأدوية. استشر طبيبك دائماً قبل تعديل الجرعات."
            : "Adherence organization tool. Always consult your physician before altering prescriptions."}
        </p>
      </div>
    </aside>
  );
}
