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
    <header className="h-16 border-b border-slate-200 bg-white px-4 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      {/* Left side: Mobile Toggle & Page context */}
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        )}
        <div className="flex items-center gap-2 text-xs md:text-sm text-slate-500">
          <Globe className="w-4 h-4 text-slate-400" />
          <span className="font-medium text-slate-700">
            {profile?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"}
          </span>
        </div>
      </div>

      {/* Right side: User actions */}
      <div className="flex items-center gap-2.5">
        {/* Quick Demo Switcher if in demo mode */}
        {isDemoUser && (
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs">
            <button
              onClick={() => signInAsDemo("PATIENT")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                profile?.role === "PATIENT"
                  ? "bg-white text-slate-900 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t("nav.patientView")}
            </button>
            <button
              onClick={() => signInAsDemo("CAREGIVER")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                profile?.role === "CAREGIVER"
                  ? "bg-white text-slate-900 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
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
        <div className="flex items-center gap-2 text-sm text-slate-800 font-medium px-2 py-1 rounded-md bg-slate-50 border border-slate-200">
          <UserCheck className="w-4 h-4 text-teal-600" />
          <span className="max-w-[140px] truncate">
            {profile?.displayName || t("nav.demoPersona")}
          </span>
        </div>

        {/* Sign Out Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          isLoading={isLoggingOut}
          className="text-xs h-9 min-h-[36px]"
          title={t("nav.signOut")}
        >
          <LogOut className="w-4 h-4 mr-1 rtl:ml-1 rtl:mr-0 text-slate-500" />
          <span className="hidden sm:inline">{t("nav.signOut")}</span>
        </Button>
      </div>
    </header>
  );
}
