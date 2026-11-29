// Assumptions behind the personalised tips (lib/tips.ts). Setup asks for time blocks, not clock
// times, so each block gets a usual hour. All placeholders: EDITH estimates, not from a source.

import type { TimeBlock } from "@/lib/types";

// Placeholder: the hour someone usually heads out in each block (24-hour clock).
export const USUAL_HOUR: Record<TimeBlock, number> = {
  early: 6,
  morning: 9,
  afternoon: 13,
  evening: 18,
  night: 21,
};

// Placeholder: the usual hour for a morning or evening workout from setup.
export const EXERCISE_HOUR = { mornings: 6, evenings: 18 };

// Placeholder: the usual dog walk, when setup doesn't say.
export const DOG_WALK_HOUR = 18;

// Placeholder: how far a commute can move, in hours either side of the usual hour.
export const COMMUTE_SHIFT = { earlier: 2, later: 1 };

// Hours worth suggesting for being outside at all (6 AM to 9 PM).
export const DAYLIGHT = { from: 6, to: 21 };

// Placeholder: a purifier needs about this long to clean a closed room.
export const PURIFIER_LEAD_MINUTES = 30;

// Placeholder: the hour after which "before bed" applies.
export const BEDTIME_FROM = 20;

// When a tip is worth showing. Below these, the change is too small to bother anyone with.
export const TIP_THRESHOLDS = {
  minCut: 0.2, // Exposure must fall by at least 20%
  badAqi: 201, // The usual time must be Poor (CPCB 201+) or worse
  veryPoorAqi: 301, // CPCB Very Poor
  maxTips: 3,
};
