"use client";

import React from "react";
import { Languages } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

interface LanguageToggleProps {
  className?: string;
  variant?: "button" | "pill" | "compact";
}

export function LanguageToggle({
  className = "",
  variant = "button",
}: LanguageToggleProps) {
  const { language, setLanguage, toggleLanguage } = useLanguage();

  const isArabic = language === "ar";

  if (variant === "pill") {
    return (
      <div
        className={`inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold ${className}`}
        role="group"
        aria-label="Language selection"
      >
        <button
          type="button"
          onClick={() => setLanguage("en")}
          className={`px-2.5 py-1 rounded-md transition-all ${
            !isArabic
              ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
          aria-pressed={!isArabic}
        >
          English
        </button>
        <button
          type="button"
          onClick={() => setLanguage("ar")}
          className={`px-2.5 py-1 rounded-md transition-all font-sans ${
            isArabic
              ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
          aria-pressed={isArabic}
        >
          العربية
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-[38px] ${className}`}
      title={isArabic ? "Switch to English" : "التبديل إلى العربية"}
      aria-label={isArabic ? "Switch to English" : "التبديل إلى العربية"}
    >
      <Languages className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
      <span className="font-semibold">{isArabic ? "English" : "العربية"}</span>
    </button>
  );
}
