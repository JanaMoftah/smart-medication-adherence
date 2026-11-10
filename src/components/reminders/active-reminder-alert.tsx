"use client";

import React, { useState, useEffect } from "react";
import { ScheduledDoseSlot } from "@/types";
import { Button } from "@/components/ui/button";
import { Bell, CheckCircle2, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

interface ActiveReminderAlertProps {
  slots: ScheduledDoseSlot[];
  onTakeDose: (slot: ScheduledDoseSlot) => void;
}

export function ActiveReminderAlert({ slots, onTakeDose }: ActiveReminderAlertProps) {
  const { t, isRTL } = useLanguage();
  const [dismissedSlotIds, setDismissedSlotIds] = useState<string[]>([]);
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      setCurrentTimeStr(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  // Find due doses: not taken, not skipped, not dismissed
  const activeDueSlots = slots.filter((slot) => {
    if (slot.status === "TAKEN" || slot.status === "SKIPPED") return false;
    if (dismissedSlotIds.includes(slot.slotId)) return false;
    // Due if scheduledTime is less than or equal to current time
    return slot.scheduledTime <= currentTimeStr;
  });

  if (activeDueSlots.length === 0) return null;

  const currentSlot = activeDueSlots[0];

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="p-5 rounded-2xl bg-teal-950 text-white shadow-apple-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-teal-700/60 animate-in slide-in-from-top-4 duration-300"
    >
      <div className="flex items-center gap-4">
        <div className="w-11 h-11 rounded-2xl bg-teal-500 text-slate-950 flex items-center justify-center font-bold flex-shrink-0 shadow-apple">
          <Bell className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-300 block">
            {t("reminders.activeAlertTitle")}
          </span>
          <p className="text-base font-bold text-white mt-0.5">
            {isRTL
              ? `حان موعد ${currentSlot.medicationName} (${currentSlot.strength}) • مجدول في ${currentSlot.scheduledTime}`
              : `Time for ${currentSlot.medicationName} (${currentSlot.strength}) • Scheduled for ${currentSlot.scheduledTime}`}
          </p>
          {currentSlot.instructions && (
            <p className="text-xs text-teal-200/80 italic mt-0.5">{currentSlot.instructions}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 self-end sm:self-center">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onTakeDose(currentSlot)}
          className="bg-white text-teal-950 hover:bg-teal-50 font-bold text-xs gap-1.5 shadow-apple min-h-[44px] px-4"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {t("reminders.markTakenQuick")}
        </Button>
        <button
          onClick={() => setDismissedSlotIds([...dismissedSlotIds, currentSlot.slotId])}
          className="p-2.5 text-teal-300 hover:text-white rounded-xl hover:bg-teal-900 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label={t("common.close")}
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
