"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { Button } from "@/components/ui/button";
import { Bell, LogOut, Globe, UserCheck, Menu, X } from "lucide-react";
import Link from "next/link";
import { LightingControl } from "@/components/ui/lighting-control";
import { LanguageToggle } from "@/components/ui/language-toggle";

interface TopbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export function Topbar({ onToggleMobileMenu, isMobileMenuOpen }: TopbarProps) {
  const { profile, signOut, signInAsDemo, isDemoUser } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl px-3 sm:px-6 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-apple select-none transition-colors duration-200">
      {/* Left side: Mobile Toggle & Page context */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex-shrink-0"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        )}
        <div className="hidden sm:flex items-center gap-2 text-xs md:text-sm text-slate-500 dark:text-slate-400 min-w-0">
          <Globe className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
          <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
            {profile?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"}
          </span>
        </div>
      </div>

      {/* Right side: User actions */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
        {/* Quick Demo Switcher if in demo mode */}
        {isDemoUser && (
          <div className="hidden lg:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => signInAsDemo("PATIENT")}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all active:scale-95 min-h-[36px] ${
                profile?.role === "PATIENT"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-apple font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {t("nav.patientView")}
            </button>
            <button
              onClick={() => signInAsDemo("CAREGIVER")}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all active:scale-95 min-h-[36px] ${
                profile?.role === "CAREGIVER"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-apple font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {t("nav.caregiverView")}
            </button>
          </div>
        )}

        {/* Language Switch Button */}
        <LanguageToggle />

        {/* Lighting Controller Button */}
        <LightingControl variant="compact" />

        {/* Profile Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-sm text-slate-800 dark:text-slate-200 font-medium px-2.5 sm:px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 min-h-[44px]">
          <UserCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
          <span className="hidden sm:inline-block max-w-[110px] md:max-w-[140px] truncate text-xs font-semibold">
            {profile?.displayName || t("nav.demoPersona")}
          </span>
        </div>

        {/* Sign Out Button - 44px touch target */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          isLoading={isLoggingOut}
          className="text-xs min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 gap-1.5 font-medium flex-shrink-0"
          title={t("nav.signOut")}
        >
          <LogOut className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span className="hidden sm:inline">{t("nav.signOut")}</span>
        </Button>
      </div>
    </header>
  );
}
