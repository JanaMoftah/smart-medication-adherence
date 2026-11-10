"use client";

import React, { useState, useRef, useEffect } from "react";
import { Sun, Moon, Flame, Monitor, Check } from "lucide-react";
import { useTheme, LightingMode } from "@/lib/theme/theme-context";

interface LightingControlProps {
  className?: string;
  variant?: "icon-only" | "compact" | "full";
}

export function LightingControl({
  className = "",
  variant = "icon-only",
}: LightingControlProps) {
  const { lightingMode, resolvedTheme, setLightingMode } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const options: {
    mode: LightingMode;
    label: string;
    description: string;
    icon: React.ElementType;
    color: string;
  }[] = [
    {
      mode: "light",
      label: "Daylight",
      description: "Clean, high-clarity clinical white",
      icon: Sun,
      color: "text-amber-500",
    },
    {
      mode: "warm",
      label: "Warm Comfort",
      description: "Low-glare amber light for evening doses",
      icon: Flame,
      color: "text-orange-500",
    },
    {
      mode: "dark",
      label: "Midnight Dark",
      description: "Deep contrast OLED dark mode",
      icon: Moon,
      color: "text-indigo-400",
    },
    {
      mode: "system",
      label: "System Auto",
      description: "Follows your device operating system",
      icon: Monitor,
      color: "text-slate-400",
    },
  ];

  const currentIcon = () => {
    if (lightingMode === "system") {
      return Monitor;
    }
    if (resolvedTheme === "dark") return Moon;
    if (resolvedTheme === "warm") return Flame;
    return Sun;
  };

  const CurrentIconComponent = currentIcon();

  const getButtonTitle = () => {
    if (lightingMode === "system") return "Website Lighting: System Auto";
    if (lightingMode === "dark") return "Website Lighting: Midnight Dark";
    if (lightingMode === "warm") return "Website Lighting: Warm Comfort";
    return "Website Lighting: Daylight";
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-[38px]`}
        aria-label={getButtonTitle()}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title={getButtonTitle()}
      >
        <CurrentIconComponent
          className={`w-4 h-4 transition-transform duration-200 ${
            resolvedTheme === "dark"
              ? "text-indigo-400"
              : resolvedTheme === "warm"
              ? "text-orange-500"
              : "text-amber-500"
          }`}
        />
        {variant !== "icon-only" && (
          <span className="text-xs font-medium capitalize hidden sm:inline">
            {lightingMode === "system" ? "Auto" : lightingMode}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className="absolute right-0 rtl:right-auto rtl:left-0 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 text-left rtl:text-right">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Website Lighting Control
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Adjust screen illumination to reduce eye strain
            </p>
          </div>

          <div className="p-1 space-y-0.5">
            {options.map((option) => {
              const Icon = option.icon;
              const isSelected = lightingMode === option.mode;

              return (
                <button
                  key={option.mode}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setLightingMode(option.mode);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left rtl:text-right transition-colors text-xs ${
                    isSelected
                      ? "bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 font-semibold"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${option.color}`} />
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {option.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {option.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0 ml-2 rtl:ml-0 rtl:mr-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
