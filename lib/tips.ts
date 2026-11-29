// Personalised tips: rules that combine setup, recent check-ins and the hourly forecast into a few
// specific changes, each with its numbers worked out here. The words live in lib/labels.ts (TIPS_TEXT),
// and Gemini may only rephrase them.

import {
  BEDTIME_FROM,
  COMMUTE_SHIFT,
  DAYLIGHT,
  DOG_WALK_HOUR,
  EXERCISE_HOUR,
  PURIFIER_LEAD_MINUTES,
  TIP_THRESHOLDS,
  USUAL_HOUR,
} from "@/config/routine";
import type { FamilyProfile } from "./family";
import type { ForecastHour } from "./forecast";
import type { Checkin, SetupAnswers, TimeBlock, TravelMode } from "./types";

export type TipDay = "today" | "tomorrow";

// Moving one outdoor activity to a cleaner hour.
export interface MoveTip {
  kind: "commute" | "exercise" | "dog";
  day: TipDay;
  usualHour: number;
  bestHour: number;
  usualAqi: number;
  bestAqi: number;
  cut: number; // Share of exposure avoided, 0-1
  leg?: "out" | "back"; // Commute only
  mode?: TravelMode; // Commute only
  exercise?: "mornings" | "evenings";
  name?: string; // The dog's name, from a family profile
  score: number;
}

// Starting the purifier before the air turns Very Poor at night.
export interface PurifierTip {
  kind: "purifier";
  day: TipDay;
  turnHour: number; // First hour that's Very Poor
  turnAqi: number;
  startMinutes: number; // Minutes after midnight to switch it on
  who: string[]; // Names, or empty when setup only says someone needs care
  score: number;
}

export type PersonalTip = MoveTip | PurifierTip;

export interface TipInput {
  setup: SetupAnswers;
  forecast: ForecastHour[];
  checkins: Checkin[];
  profiles: FamilyProfile[];
  now: string; // "YYYY-MM-DDTHH:00", IST
  away?: boolean; // Travelling: the forecast isn't home's, so only tips about you, not home, apply
}

// Riding inside a metro, bus or closed car takes in less of the outside air, so those tips rank lower.
const EXPOSED: TravelMode[] = ["walk", "cycle", "two-wheeler", "auto"];

const hourOf = (time: string) => Number(time.slice(11, 13));

function addDay(date: string): string {
  return new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);
}

function at(forecast: ForecastHour[], date: string, hour: number): ForecastHour | undefined {
  return forecast.find((f) => f.time === `${date}T${String(hour).padStart(2, "0")}:00`);
}

// PM2.5 when both hours have it, so the cut reflects what's breathed; else the index.
function cutBetween(usual: ForecastHour, best: ForecastHour): number {
  const [a, b] = usual.pm25 !== null && best.pm25 !== null ? [usual.pm25, best.pm25] : [usual.aqi, best.aqi];
  return a > 0 ? Math.max(0, 1 - b / a) : 0;
}

// The next time this hour comes round: later today, or tomorrow.
function dayFor(now: string, hour: number): { day: TipDay; date: string } {
  const today = now.slice(0, 10);
  return hourOf(now) < hour ? { day: "today", date: today } : { day: "tomorrow", date: addDay(today) };
}

// The cleanest hour in a range, and the tip if moving there is worth it.
// `now` keeps today's suggestions to hours still to come.
function bestMove(forecast: ForecastHour[], date: string, usualHour: number, from: number, to: number, now: string) {
  const usual = at(forecast, date, usualHour);
  if (!usual || usual.aqi < TIP_THRESHOLDS.badAqi) return null;
  const earliest = date === now.slice(0, 10) ? hourOf(now) + 1 : 0;
  let best: ForecastHour | undefined;
  for (let h = Math.max(0, from, earliest); h <= Math.min(23, to); h++) {
    const hour = at(forecast, date, h);
    if (hour && (!best || (hour.pm25 ?? hour.aqi) < (best.pm25 ?? best.aqi))) best = hour;
  }
  if (!best || hourOf(best.time) === usualHour) return null;
  const cut = cutBetween(usual, best);
  if (cut < TIP_THRESHOLDS.minCut) return null;
  return { usualHour, bestHour: hourOf(best.time), usualAqi: usual.aqi, bestAqi: best.aqi, cut };
}

// The blocks someone is actually out in: from the last week's check-ins once there are 3, else setup.
export function usualBlocks(setup: SetupAnswers, checkins: Checkin[], today: string): TimeBlock[] {
  const weekAgo = new Date(Date.parse(today) - 7 * 86_400_000).toISOString().slice(0, 10);
  const recent = checkins.filter((c) => c.date >= weekAgo && c.date < today);
  if (recent.length < 3) return setup.outdoorBlocks;
  const counts = new Map<TimeBlock, number>();
  for (const c of recent) for (const b of new Set(c.outdoorBlocks)) counts.set(b, (counts.get(b) ?? 0) + 1);
  return [...counts].filter(([, n]) => n * 2 >= recent.length).map(([b]) => b);
}

// Whether setup's days a week include this date: weekdays first, then Saturday, then Sunday.
export function commutesOn(setup: SetupAnswers, date: string): boolean {
  if (setup.trip.kind === "wfh" || setup.trip.daysPerWeek <= 0) return false;
  const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday 0 ... Sunday 6
  return weekday < setup.trip.daysPerWeek;
}

function commuteTip({ setup, forecast, checkins, now }: TipInput): MoveTip | null {
  const blocks = usualBlocks(setup, checkins, now.slice(0, 10));
  const outBlock = blocks.find((b) => b === "early" || b === "morning") ?? "morning";
  const backBlock = blocks.find((b) => b === "evening" || b === "night") ?? "evening";
  const legs = [
    { leg: "out" as const, hour: USUAL_HOUR[outBlock] },
    { leg: "back" as const, hour: USUAL_HOUR[backBlock] },
  ];
  let best: MoveTip | null = null;
  for (const { leg, hour } of legs) {
    const { day, date } = dayFor(now, hour);
    if (!commutesOn(setup, date)) continue;
    const move = bestMove(forecast, date, hour, hour - COMMUTE_SHIFT.earlier, hour + COMMUTE_SHIFT.later, now);
    if (!move) continue;
    const weight = EXPOSED.includes(setup.trip.mode) ? 1.2 : 1;
    const tip: MoveTip = { kind: "commute", day, leg, mode: setup.trip.mode, ...move, score: move.cut * weight };
    if (!best || tip.score > best.score) best = tip;
  }
  return best;
}

function exerciseTip({ setup, forecast, now }: TipInput): MoveTip | null {
  if (setup.exercise === "no") return null;
  const kinds = setup.exercise === "both" ? (["mornings", "evenings"] as const) : [setup.exercise];
  let best: MoveTip | null = null;
  for (const exercise of kinds) {
    const hour = EXERCISE_HOUR[exercise];
    const { day, date } = dayFor(now, hour);
    const move = bestMove(forecast, date, hour, DAYLIGHT.from, DAYLIGHT.to, now);
    if (!move) continue;
    const tip: MoveTip = { kind: "exercise", day, exercise, ...move, score: move.cut * 1.1 }; // Breathing hard takes in more
    if (!best || tip.score > best.score) best = tip;
  }
  return best;
}

function dogTip({ setup, forecast, profiles, now }: TipInput): MoveTip | null {
  if (setup.pets.dog <= 0) return null;
  const { day, date } = dayFor(now, DOG_WALK_HOUR);
  const move = bestMove(forecast, date, DOG_WALK_HOUR, DAYLIGHT.from, DAYLIGHT.to, now);
  if (!move) return null;
  const names = profiles.filter((p) => p.kind === "pet" && p.petType === "dog").map((p) => p.name);
  return { kind: "dog", day, ...move, name: names.length === 1 ? names[0] : undefined, score: move.cut * 0.8 };
}

// Who in the home needs clean air at night: named elder and child profiles first, else setup's answer.
function careNames(setup: SetupAnswers, profiles: FamilyProfile[]): string[] | null {
  const named = profiles.filter((p) => p.kind === "elder" || p.kind === "child").map((p) => p.name);
  if (named.length) return named;
  const needsCare = setup.extraCare.some((c) => c !== "none");
  return needsCare ? [] : null;
}

function purifierTip({ setup, forecast, profiles, now }: TipInput): PurifierTip | null {
  if (setup.purifier === "no") return null;
  const who = careNames(setup, profiles);
  if (who === null) return null;
  const { day, date } = dayFor(now, BEDTIME_FROM);
  // Only when the evening starts below Very Poor and turns during it: otherwise "start early" means nothing.
  const before = at(forecast, date, BEDTIME_FROM - 1);
  if (!before || before.aqi >= TIP_THRESHOLDS.veryPoorAqi) return null;
  for (let h = BEDTIME_FROM; h <= 23; h++) {
    const hour = at(forecast, date, h);
    if (hour && hour.aqi >= TIP_THRESHOLDS.veryPoorAqi) {
      return { kind: "purifier", day, turnHour: h, turnAqi: hour.aqi, startMinutes: h * 60 - PURIFIER_LEAD_MINUTES, who, score: 0.9 };
    }
  }
  return null;
}

// The few tips that apply to this home and are worth acting on, best first.
export function personalTips(input: TipInput): PersonalTip[] {
  if (input.forecast.length === 0) return [];
  const rules = input.away ? [exerciseTip(input)] : [commuteTip(input), exerciseTip(input), purifierTip(input), dogTip(input)];
  return rules
    .filter((t): t is PersonalTip => t !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, TIP_THRESHOLDS.maxTips);
}
