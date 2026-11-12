/**
 * Multi-Dimensional Adherence Pattern Analytics & AI Coaching Engine
 * Powered by Google Gemini 3.5 Flash (FR-01, FR-02, Section 7.6)
 *
 * Evaluates time-of-day slots, weekday vs weekend drop-offs, confirmation latency,
 * skip reason distributions, and generates compassionate behavioral coaching tips.
 */

import { callGeminiApi } from "./gemini-client";
import type { DoseLog, SkipReason } from "../../types/index";

export type TimeOfDaySlot = "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT";

export interface SlotAdherenceStats {
  slot: TimeOfDaySlot;
  totalScheduled: number;
  takenCount: number;
  adherencePercentage: number;
}

export interface WeekdayWeekendStats {
  weekdayScheduled: number;
  weekdayTaken: number;
  weekdayAdherencePercentage: number;
  weekendScheduled: number;
  weekendTaken: number;
  weekendAdherencePercentage: number;
  weekendDropOff: boolean;
}

export interface LatencySummary {
  onTimeCount: number;
  delayedCount: number;
  averageDelayMinutes: number;
}

export interface SkipReasonBreakdown {
  reason: SkipReason;
  count: number;
  percentage: number;
}

export interface AdherencePatternAnalysis {
  totalDoses: number;
  overallAdherencePercentage: number;
  slotStats: Record<TimeOfDaySlot, SlotAdherenceStats>;
  weekdayWeekendStats: WeekdayWeekendStats;
  latencySummary: LatencySummary;
  skipReasons: SkipReasonBreakdown[];
  primaryDropOffInsight?: string;
  coachingTips: string[];
  engine: "GEMINI_3_5_FLASH" | "DETERMINISTIC_RULES";
}

export function categorizeTimeOfDay(timeStr: string): TimeOfDaySlot {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "MORNING";
  const hour = parseInt(match[1], 10);
  if (hour >= 5 && hour < 12) return "MORNING";
  if (hour >= 12 && hour < 17) return "AFTERNOON";
  if (hour >= 17 && hour < 22) return "EVENING";
  return "NIGHT";
}

export function computeDoseLatencyMinutes(scheduledTime: string, actualTakenAt: string): number {
  try {
    const actualDate = new Date(actualTakenAt);
    if (isNaN(actualDate.getTime())) return 0;

    let sHour = 8;
    let sMin = 0;
    const timeMatch = scheduledTime.match(/(\d{1,2}):(\d{2})/);
    if (timeMatch) {
      sHour = parseInt(timeMatch[1], 10);
      sMin = parseInt(timeMatch[2], 10);
    }

    const actualHours = actualDate.getUTCHours();
    const actualMinutes = actualDate.getUTCMinutes();

    const actualTotalMinutes = actualHours * 60 + actualMinutes;
    const scheduledTotalMinutes = sHour * 60 + sMin;

    let diff = actualTotalMinutes - scheduledTotalMinutes;
    if (diff > 720) diff -= 1440;
    if (diff < -720) diff += 1440;

    return Math.max(0, diff);
  } catch {
    return 0;
  }
}

export function calculateAdherencePatterns(doseLogs: DoseLog[]): Omit<AdherencePatternAnalysis, "coachingTips" | "engine"> {
  const totalDoses = doseLogs.length;
  if (totalDoses === 0) {
    const emptySlot = (slot: TimeOfDaySlot): SlotAdherenceStats => ({
      slot,
      totalScheduled: 0,
      takenCount: 0,
      adherencePercentage: 100,
    });

    return {
      totalDoses: 0,
      overallAdherencePercentage: 100,
      slotStats: {
        MORNING: emptySlot("MORNING"),
        AFTERNOON: emptySlot("AFTERNOON"),
        EVENING: emptySlot("EVENING"),
        NIGHT: emptySlot("NIGHT"),
      },
      weekdayWeekendStats: {
        weekdayScheduled: 0,
        weekdayTaken: 0,
        weekdayAdherencePercentage: 100,
        weekendScheduled: 0,
        weekendTaken: 0,
        weekendAdherencePercentage: 100,
        weekendDropOff: false,
      },
      latencySummary: {
        onTimeCount: 0,
        delayedCount: 0,
        averageDelayMinutes: 0,
      },
      skipReasons: [],
    };
  }

  let takenCount = 0;
  const slotCounts: Record<TimeOfDaySlot, { scheduled: number; taken: number }> = {
    MORNING: { scheduled: 0, taken: 0 },
    AFTERNOON: { scheduled: 0, taken: 0 },
    EVENING: { scheduled: 0, taken: 0 },
    NIGHT: { scheduled: 0, taken: 0 },
  };

  let weekdayScheduled = 0;
  let weekdayTaken = 0;
  let weekendScheduled = 0;
  let weekendTaken = 0;

  let onTimeCount = 0;
  let delayedCount = 0;
  let totalDelayMinutes = 0;

  const skipReasonMap = new Map<SkipReason, number>();

  for (const log of doseLogs) {
    const isTaken = log.status === "TAKEN";
    if (isTaken) takenCount++;

    const slot = categorizeTimeOfDay(log.scheduledTime);
    slotCounts[slot].scheduled++;
    if (isTaken) slotCounts[slot].taken++;

    const dateParts = log.scheduledDate.split("-");
    if (dateParts.length === 3) {
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1;
      const day = parseInt(dateParts[2], 10);
      const d = new Date(Date.UTC(year, month, day));
      const dayOfWeek = d.getUTCDay();
      const isWeekend = dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0;

      if (isWeekend) {
        weekendScheduled++;
        if (isTaken) weekendTaken++;
      } else {
        weekdayScheduled++;
        if (isTaken) weekdayTaken++;
      }
    }

    if (isTaken && log.actualTakenAt) {
      const delay = computeDoseLatencyMinutes(log.scheduledTime, log.actualTakenAt);
      if (delay <= 30) {
        onTimeCount++;
      } else {
        delayedCount++;
        totalDelayMinutes += delay;
      }
    } else if (isTaken) {
      onTimeCount++;
    }

    if (log.status === "SKIPPED" && log.skipReason) {
      skipReasonMap.set(log.skipReason, (skipReasonMap.get(log.skipReason) || 0) + 1);
    }
  }

  const overallAdherencePercentage = Math.round((takenCount / totalDoses) * 100);

  const slotStats: Record<TimeOfDaySlot, SlotAdherenceStats> = {
    MORNING: {
      slot: "MORNING",
      totalScheduled: slotCounts.MORNING.scheduled,
      takenCount: slotCounts.MORNING.taken,
      adherencePercentage:
        slotCounts.MORNING.scheduled > 0
          ? Math.round((slotCounts.MORNING.taken / slotCounts.MORNING.scheduled) * 100)
          : 100,
    },
    AFTERNOON: {
      slot: "AFTERNOON",
      totalScheduled: slotCounts.AFTERNOON.scheduled,
      takenCount: slotCounts.AFTERNOON.taken,
      adherencePercentage:
        slotCounts.AFTERNOON.scheduled > 0
          ? Math.round((slotCounts.AFTERNOON.taken / slotCounts.AFTERNOON.scheduled) * 100)
          : 100,
    },
    EVENING: {
      slot: "EVENING",
      totalScheduled: slotCounts.EVENING.scheduled,
      takenCount: slotCounts.EVENING.taken,
      adherencePercentage:
        slotCounts.EVENING.scheduled > 0
          ? Math.round((slotCounts.EVENING.taken / slotCounts.EVENING.scheduled) * 100)
          : 100,
    },
    NIGHT: {
      slot: "NIGHT",
      totalScheduled: slotCounts.NIGHT.scheduled,
      takenCount: slotCounts.NIGHT.taken,
      adherencePercentage:
        slotCounts.NIGHT.scheduled > 0
          ? Math.round((slotCounts.NIGHT.taken / slotCounts.NIGHT.scheduled) * 100)
          : 100,
    },
  };

  const weekdayAdherencePercentage =
    weekdayScheduled > 0 ? Math.round((weekdayTaken / weekdayScheduled) * 100) : 100;
  const weekendAdherencePercentage =
    weekendScheduled > 0 ? Math.round((weekendTaken / weekendScheduled) * 100) : 100;

  const weekendDropOff = weekdayAdherencePercentage - weekendAdherencePercentage >= 15;

  const latencySummary: LatencySummary = {
    onTimeCount,
    delayedCount,
    averageDelayMinutes: delayedCount > 0 ? Math.round(totalDelayMinutes / delayedCount) : 0,
  };

  const totalSkips = Array.from(skipReasonMap.values()).reduce((a, b) => a + b, 0);
  const skipReasons: SkipReasonBreakdown[] = Array.from(skipReasonMap.entries()).map(
    ([reason, count]) => ({
      reason,
      count,
      percentage: totalSkips > 0 ? Math.round((count / totalSkips) * 100) : 0,
    })
  );

  let primaryDropOffInsight: string | undefined;
  if (weekendDropOff) {
    primaryDropOffInsight = `Adherence drops by ${
      weekdayAdherencePercentage - weekendAdherencePercentage
    }% on weekends compared to weekdays.`;
  } else {
    const slots = (Object.keys(slotStats) as TimeOfDaySlot[]).filter(
      (s) => slotStats[s].totalScheduled >= 3
    );
    if (slots.length > 0) {
      const lowest = slots.reduce((prev, curr) =>
        slotStats[curr].adherencePercentage < slotStats[prev].adherencePercentage ? curr : prev
      );
      if (slotStats[lowest].adherencePercentage < 80) {
        primaryDropOffInsight = `Adherence is lowest during ${lowest.toLowerCase()} doses (${
          slotStats[lowest].adherencePercentage
        }%).`;
      }
    }
  }

  return {
    totalDoses,
    overallAdherencePercentage,
    slotStats,
    weekdayWeekendStats: {
      weekdayScheduled,
      weekdayTaken,
      weekdayAdherencePercentage,
      weekendScheduled,
      weekendTaken,
      weekendAdherencePercentage,
      weekendDropOff,
    },
    latencySummary,
    skipReasons,
    primaryDropOffInsight,
  };
}

const COACHING_SCHEMA = {
  type: "object",
  properties: {
    primaryDropOffInsight: { type: "string" },
    coachingTips: { type: "array", items: { type: "string" } },
  },
  required: ["coachingTips"],
};

export async function generateAdherenceCoachingAI(
  doseLogs: DoseLog[],
  lang: "en" | "ar" = "en"
): Promise<AdherencePatternAnalysis> {
  const baseStats = calculateAdherencePatterns(doseLogs);

  const fallbackTips =
    lang === "ar"
      ? [
          "اربط مواعيد أدويتك بروتين يومي معتاد، مثل تنظيف الأسنان صباحاً أو وقت الإفطار.",
          "ضع علبة الدواء أو المنبه في مكان بارز لتفادي التأخير في العطلات الأسبوعية.",
          "استشر طبيبك إذا كانت الأعراض الجانبية سبباً في تفويت أي جرعة.",
        ]
      : [
          "Anchor medication times to established habits, such as brushing your teeth or morning breakfast.",
          "Place reminder cues or pill organizers in plain sight to prevent weekend routine disruptions.",
          "Consult your prescribing physician if side effects are causing you to skip doses.",
        ];

  if (doseLogs.length < 3) {
    return {
      ...baseStats,
      coachingTips: fallbackTips.slice(0, 2),
      engine: "DETERMINISTIC_RULES",
    };
  }

  try {
    const prompt = [
      `You are an empathetic, behavioral adherence coaching AI for a chronic medication adherence platform.`,
      `Language: ${lang === "ar" ? "Arabic" : "English"}.`,
      `Patient Adherence Patterns:`,
      JSON.stringify(
        {
          overallAdherencePercentage: baseStats.overallAdherencePercentage,
          slots: baseStats.slotStats,
          weekdayVsWeekend: baseStats.weekdayWeekendStats,
          latency: baseStats.latencySummary,
          skipReasons: baseStats.skipReasons,
        },
        null,
        2
      ),
      `TASK:`,
      `1. Identify the most significant barrier or drop-off pattern (e.g. weekend disruption, evening fatigue, delayed doses, side effect skips).`,
      `2. Formulate 3 positive, empowering, non-judgmental behavioral coaching tips tailored to this specific pattern.`,
      `3. Never shame or reprimand the patient. Celebrate existing consistency and offer pragmatic micro-habits.`,
    ].join("\n\n");

    const geminiRes = await callGeminiApi<{
      primaryDropOffInsight?: string;
      coachingTips?: string[];
    }>({
      systemInstruction:
        "You are an encouraging, evidence-based behavioral health coach running on Gemini 3.5 Flash.",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 500,
        responseMimeType: "application/json",
        responseSchema: COACHING_SCHEMA,
      },
      timeoutMs: 10000,
    });

    if (
      geminiRes.success &&
      geminiRes.data?.coachingTips &&
      geminiRes.data.coachingTips.length > 0
    ) {
      return {
        ...baseStats,
        primaryDropOffInsight:
          geminiRes.data.primaryDropOffInsight || baseStats.primaryDropOffInsight,
        coachingTips: geminiRes.data.coachingTips,
        engine: "GEMINI_3_5_FLASH",
      };
    }
  } catch (err) {
    console.warn("[adherence-analytics] Gemini coaching call failed, using fallback:", err);
  }

  return {
    ...baseStats,
    coachingTips: fallbackTips,
    engine: "DETERMINISTIC_RULES",
  };
}
