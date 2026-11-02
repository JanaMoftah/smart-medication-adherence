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

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

const navItems: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Medications", href: "/medications", icon: Pill },
  { name: "Schedules", href: "/schedules", icon: CalendarDays },
  { name: "Dose History", href: "/dose-history", icon: History },
  { name: "Lab Reports", href: "/lab-reports", icon: FileText },
  { name: "Lab Trends", href: "/lab-results/trends", icon: LineChart },
  { name: "Caregivers", href: "/caregivers", icon: Users },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const { profile, isDemoUser } = useAuth();

  return (
    <aside
      className={clsx(
        "flex flex-col w-64 bg-slate-900 text-white min-h-screen border-r border-slate-800",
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
            SmartMed
          </h1>
          <p className="text-xs text-teal-300 font-medium">Adherence Platform</p>
        </div>
      </div>

      {/* Demo Persona Indicator if active */}
      {isDemoUser && (
        <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-teal-950/80 border border-teal-800/80 flex items-center gap-2 text-xs text-teal-200">
          <ShieldCheck className="w-4 h-4 text-teal-400 flex-shrink-0" />
          <span>Demo Persona: {profile?.displayName?.split(" ")[0] || "User"}</span>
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

          return (
            <Link
              key={item.name}
              href={item.href}
              className={clsx(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]",
                isActive
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Regulatory & Privacy Note */}
      <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 leading-normal">
        <p className="font-semibold text-slate-300 mb-0.5">Non-Diagnostic Platform</p>
        <p>For tracking & adherence organization only. Never alter prescriptions without doctor approval.</p>
      </div>
    </aside>
  );
}
