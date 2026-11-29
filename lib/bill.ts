// The bill decoder: Decode, Check and Plan. Every figure here is worked out from the bill and
// config/tariff-delhi.ts; the words live in lib/labels.ts, and Gemini may only rephrase them.

import { APPLIANCE_CUTS } from "@/config/appliances";
import { DELHI_SUBSIDY, DELHI_TARIFF, ELECTRICITY_TAX } from "@/config/tariff-delhi";
import { AC_HOURS_BAND, AC_KW, AC_NIGHT_HOURS, GEYSER_KWH, HEATER_KW } from "./factors";
import { householdKwh, isWinter } from "./footprint";
import type { Bill, BillDetails, Checkin, Discom, SetupAnswers } from "./types";

const DAY_MS = 86_400_000;

// Placeholder: load assumed for estimates when the bill doesn't show it. The smallest band.
export const DEFAULT_LOAD_KW = 2;

// A printed line within this of the expected amount counts as matching (rounding, part-rupee steps).
export function tolerance(amount: number): number {
  return Math.max(5, Math.abs(amount) * 0.02);
}

export function daysBetween(start: string, end: string): number {
  return Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS);
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

// Days a bill covers, both ends included.
export function billDays(bill: Pick<Bill, "periodStart" | "periodEnd">): number {
  return daysBetween(bill.periodStart, bill.periodEnd) + 1;
}

// How many months' worth of slab a period gets: each day counts 1 / the days in its month, as BSES
// prorates ("200/total days in month x days in use"). A full calendar month is exactly 1.
export function monthShare(start: string, end: string): number {
  let share = 0;
  for (let day = start; day <= end; day = addDays(day, 1)) {
    const d = new Date(day);
    share += 1 / new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  }
  return Math.round(share * 1e6) / 1e6; // So a full month is exactly 1, not 0.9999…
}

// --- The tariff ---

export function energyCharge(units: number, share = 1): number {
  let charge = 0;
  let below = 0;
  for (const slab of DELHI_TARIFF.slabs) {
    const top = slab.upTo === null ? Infinity : slab.upTo * share;
    if (units > below) charge += (Math.min(units, top) - below) * slab.rate;
    below = top;
  }
  return charge;
}

export function fixedCharge(loadKw: number, share = 1): number {
  const band = DELHI_TARIFF.fixed.find((b) => b.upToKw === null || loadKw <= b.upToKw)!;
  return loadKw * band.perKw * share;
}

// NDMC isn't charged the 8% and 7%, nor the MCD electricity tax. Unknown DISCOMs are assumed to be
// one of the three that are, as most Delhi homes are.
function isNdmc(discom: Discom | null | undefined): boolean {
  return discom === "NDMC";
}

export interface BillOptions {
  share?: number; // From monthShare
  loadKw?: number | null;
  discom?: Discom | null;
  ppacRate?: number; // PPAC as a share of energy + fixed, from a real bill
  subsidy?: boolean; // Whether this home gets the Delhi subsidy
}

export interface ComputedBill {
  energy: number;
  fixed: number;
  ppac: number;
  deficitSurcharge: number;
  pensionSurcharge: number;
  tax: number;
  subsidy: number;
  total: number;
}

// The Delhi subsidy on a current bill. Whole bill up to 200 units, up to Rs 800 up to 400, both prorated.
export function subsidyFor(units: number, currentBill: number, share = 1): number {
  if (units <= DELHI_SUBSIDY.freeUpTo * share) return currentBill;
  if (units <= DELHI_SUBSIDY.capUpTo * share) return Math.min(currentBill, DELHI_SUBSIDY.cap * share);
  return 0;
}

export function electricityTax(energy: number, fixed: number, ppac: number, discom: Discom | null | undefined): number {
  if (isNdmc(discom)) return 0;
  const ppacOnEnergy = energy + fixed > 0 ? (ppac * energy) / (energy + fixed) : 0;
  return (ELECTRICITY_TAX.pct / 100) * (energy * (1 + DELHI_TARIFF.deficitSurchargePct / 100) + ppacOnEnergy);
}

export function computeBill(units: number, options: BillOptions = {}): ComputedBill {
  const share = options.share ?? 1;
  const energy = energyCharge(units, share);
  const fixed = fixedCharge(options.loadKw ?? DEFAULT_LOAD_KW, share);
  const base = energy + fixed;
  const ndmc = isNdmc(options.discom);
  const ppac = base * (options.ppacRate ?? 0);
  const deficitSurcharge = ndmc ? 0 : (base * DELHI_TARIFF.deficitSurchargePct) / 100;
  const pensionSurcharge = ndmc ? 0 : (base * DELHI_TARIFF.pensionSurchargePct) / 100;
  const tax = electricityTax(energy, fixed, ppac, options.discom);
  const current = base + ppac + deficitSurcharge + pensionSurcharge + tax;
  const subsidy = options.subsidy ? subsidyFor(units, current, share) : 0;
  return { energy, fixed, ppac, deficitSurcharge, pensionSurcharge, tax, subsidy, total: current - subsidy };
}

// PPAC on a bill as a share of its energy + fixed charges, or 0 when it can't be told.
export function ppacRateOf(details: BillDetails | undefined): number {
  if (!details || details.energyCharges === null || details.fixedCharges === null || details.ppac === null) return 0;
  const base = details.energyCharges + details.fixedCharges;
  return base > 0 ? Math.min(1, Math.max(0, details.ppac / base)) : 0;
}

// --- Decode ---

export type ChargeKey =
  | "energyCharges"
  | "fixedCharges"
  | "ppac"
  | "deficitSurcharge"
  | "pensionSurcharge"
  | "electricityTax"
  | "otherCharges"
  | "subsidy"
  | "arrears"
  | "totalPayable";

const CHARGE_ORDER: ChargeKey[] = [
  "energyCharges",
  "fixedCharges",
  "ppac",
  "deficitSurcharge",
  "pensionSurcharge",
  "electricityTax",
  "otherCharges",
  "subsidy",
  "arrears",
  "totalPayable",
];

export interface DecodeLine {
  key: ChargeKey;
  amount: number;
}

// Each charge printed on the bill, in the order a bill shows them. The words come from labels.
export function decodeBill(details: BillDetails | undefined): DecodeLine[] {
  if (!details) return [];
  return CHARGE_ORDER.flatMap((key) => {
    const amount = details[key];
    return amount === null || amount === undefined ? [] : [{ key, amount }];
  });
}

// --- Check ---

export type CheckStatus = "ok" | "differs" | "info";

export interface CheckRow {
  key: ChargeKey;
  printed: number;
  expected: number | null;
  status: CheckStatus;
  reason?: "noLoad" | "ppacRate" | "notOptedIn" | "partsMissing";
}

// A line matches if it's close to the prorated amount or, in case a DISCOM bills a whole month, the
// plain monthly one.
function matches(printed: number, ...expected: number[]): boolean {
  return expected.some((e) => Math.abs(printed - e) <= tolerance(e));
}

function row(key: ChargeKey, printed: number, expected: number, alternative = expected): CheckRow {
  return { key, printed, expected, status: matches(printed, expected, alternative) ? "ok" : "differs" };
}

// Recomputes each line the tariff fixes, and whether the printed parts add up to the total.
export function checkBill(bill: Bill): CheckRow[] {
  const d = bill.details;
  if (!d) return [];
  const share = monthShare(bill.periodStart, bill.periodEnd);
  const rows: CheckRow[] = [];
  const e = d.energyCharges;
  const f = d.fixedCharges;

  if (e !== null) rows.push(row("energyCharges", e, energyCharge(bill.units, share), energyCharge(bill.units)));

  if (f !== null) {
    rows.push(
      d.sanctionedLoadKw !== null
        ? row("fixedCharges", f, fixedCharge(d.sanctionedLoadKw, share), fixedCharge(d.sanctionedLoadKw))
        : { key: "fixedCharges", printed: f, expected: null, status: "info", reason: "noLoad" },
    );
  }

  if (e !== null && f !== null) {
    const base = e + f;
    if (d.ppac !== null) rows.push({ key: "ppac", printed: d.ppac, expected: base > 0 ? (d.ppac / base) * 100 : null, status: "info", reason: "ppacRate" });
    if (!isNdmc(d.discom)) {
      if (d.deficitSurcharge !== null) rows.push(row("deficitSurcharge", d.deficitSurcharge, (base * DELHI_TARIFF.deficitSurchargePct) / 100));
      if (d.pensionSurcharge !== null) rows.push(row("pensionSurcharge", d.pensionSurcharge, (base * DELHI_TARIFF.pensionSurchargePct) / 100));
      if (d.electricityTax !== null) rows.push(row("electricityTax", d.electricityTax, electricityTax(e, f, d.ppac ?? 0, d.discom)));
    }

    const current = base + (d.ppac ?? 0) + (d.deficitSurcharge ?? 0) + (d.pensionSurcharge ?? 0) + (d.electricityTax ?? 0);
    const expectedSubsidy = subsidyFor(bill.units, current, share);
    if (d.subsidy !== null && d.subsidy > 0) {
      rows.push(row("subsidy", d.subsidy, expectedSubsidy, subsidyFor(bill.units, current)));
    } else if (expectedSubsidy > 0) {
      // Within the subsidy limits but none given: most likely not opted in this year. Not a billing error.
      rows.push({ key: "subsidy", printed: 0, expected: expectedSubsidy, status: "info", reason: "notOptedIn" });
    }

    if (d.totalPayable !== null) {
      const parts = current + (d.otherCharges ?? 0) + (d.arrears ?? 0) - (d.subsidy ?? 0);
      const total = row("totalPayable", d.totalPayable, parts);
      rows.push(total.status === "differs" ? { ...total, reason: "partsMissing" } : total);
    }
  }

  return rows;
}

// Several mismatches at once usually mean the photo was misread, not that the bill is wrong.
export const MISREAD_AT = 3;

// --- Plan ---

export type LimitKind = "free" | "capped" | "slab";

export interface Limit {
  units: number; // Prorated to this cycle's days
  nominal: number; // The monthly figure people know, e.g. 200
  kind: LimitKind;
}

// A daily target only helps when the cycle is over the limit or within this share of it.
const TARGET_NEAR = 0.15;

export type CutKind = "acSetting" | "acHour" | "geyser" | "heater";

export interface Cut {
  kind: CutKind;
  units: number; // Saved over the rest of the cycle
  inr: number;
}

export interface Plan {
  cycleStart: string;
  cycleEnd: string;
  days: number;
  remaining: number;
  soFar: number;
  projected: number;
  projectedInr: number; // The bill this cycle is heading for
  subsidy: "yes" | "no" | "assumed"; // From the last bill; assumed when it was typed in
  limit: Limit | null;
  over: number; // Projected units above the limit; negative means under it
  extraInr: number; // What going over costs; 0 when under
  dailyTarget: number | null; // Units a day to stay at or under the limit
  cuts: Cut[];
  cutsUnits: number;
  cutsInr: number; // All the cuts together, which can differ from adding each one's saving
  cutsGetUnder: boolean;
  checkinDays: number;
}

export interface PlanInput {
  bill: Bill; // The latest bill
  checkins: Checkin[];
  setup: SetupAnswers;
  today: string;
  calibration: number; // From currentCalibration, so check-in estimates match this home's bills
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

// Null when the latest bill is too old to plan from: the next one should have arrived.
export function planBill({ bill, checkins, setup, today, calibration }: PlanInput): Plan | null {
  const days = Math.min(35, Math.max(25, billDays(bill)));
  let cycleStart = addDays(bill.periodEnd, 1);
  for (let cycles = 0; daysBetween(cycleStart, today) >= days; cycles++) {
    if (cycles >= 1) return null;
    cycleStart = addDays(cycleStart, days);
  }
  const cycleEnd = addDays(cycleStart, days - 1);
  const share = monthShare(cycleStart, cycleEnd);
  const elapsed = Math.max(0, daysBetween(cycleStart, today)); // Days fully gone, not counting today
  const remaining = days - elapsed;

  const inCycle = checkins.filter((c) => c.date >= cycleStart && c.date < today);
  const logged = inCycle.map((c) => householdKwh(c.energy, setup) * calibration);
  const billRate = bill.units / billDays(bill);
  const soFar = logged.reduce((a, b) => a + b, 0) + Math.max(0, elapsed - logged.length) * billRate;
  const rate = logged.length >= 3 ? mean(logged) : billRate;
  const projected = soFar + rate * remaining;

  const d = bill.details;
  const subsidy = !d ? "assumed" : (d.subsidy ?? 0) > 0 ? "yes" : "no";
  const options: BillOptions = {
    share,
    loadKw: d?.sanctionedLoadKw ?? null,
    discom: d?.discom ?? null,
    ppacRate: ppacRateOf(d),
    subsidy: subsidy !== "no",
  };
  const cost = (units: number) => computeBill(Math.max(0, units), options).total;

  // Limits worth staying under: the subsidy ones if this home gets it, else the slab edges.
  const edges: Limit[] = DELHI_TARIFF.slabs
    .filter((s) => s.upTo !== null)
    .map((s) => ({
      units: s.upTo! * share,
      nominal: s.upTo!,
      kind: subsidy === "no" ? "slab" : s.upTo === DELHI_SUBSIDY.freeUpTo ? "free" : s.upTo === DELHI_SUBSIDY.capUpTo ? "capped" : "slab",
    }));
  // The lowest limit still within reach that the cycle is heading over; else the next one above.
  const limit = edges.find((l) => soFar < l.units && projected > l.units) ?? edges.find((l) => l.units >= projected) ?? null;
  const over = limit ? projected - limit.units : 0;
  const extraInr = limit && over > 0 ? cost(projected) - cost(limit.units) : 0;
  const close = limit !== null && (over > 0 || -over < limit.units * TARGET_NEAR);
  const dailyTarget = limit && close && remaining > 0 && soFar < limit.units ? (limit.units - soFar) / remaining : null;

  const cuts = cutsFor(setup, inCycle.length ? inCycle : checkins.slice(-14), today, calibration, remaining)
    .map((c) => ({ ...c, inr: cost(projected) - cost(projected - c.units) }))
    .filter((c) => c.units >= 1);
  const cutsUnits = cuts.reduce((sum, c) => sum + c.units, 0);

  return {
    cycleStart,
    cycleEnd,
    days,
    remaining,
    soFar,
    projected,
    projectedInr: cost(projected),
    subsidy,
    limit,
    over,
    extraInr,
    dailyTarget,
    cuts,
    cutsUnits,
    cutsInr: cuts.length ? cost(projected) - cost(projected - cutsUnits) : 0,
    cutsGetUnder: !!limit && over > 0 && projected - cutsUnits <= limit.units,
    checkinDays: inCycle.length,
  };
}

// Cuts that fit this home, from setup and how the recent check-ins say the appliances are used.
function cutsFor(setup: SetupAnswers, recent: Checkin[], today: string, calibration: number, remaining: number): Omit<Cut, "inr">[] {
  const cuts: Omit<Cut, "inr">[] = [];
  const overCycle = (kwhPerDay: number) => kwhPerDay * calibration * remaining;

  if (setup.acs > 0) {
    const acHours = recent.length
      ? mean(recent.map((c) => c.energy.acDayHours + AC_NIGHT_HOURS[c.energy.acNight]))
      : isWinter(today) ? 0 : AC_HOURS_BAND[setup.acHoursBand];
    const acKwh = setup.acs * AC_KW * acHours;
    if (acKwh > 0) {
      const degrees = APPLIANCE_CUTS.acSuggestedSetting - APPLIANCE_CUTS.acUsualSetting;
      cuts.push({ kind: "acSetting", units: overCycle(acKwh * APPLIANCE_CUTS.acSavingPerDegree * degrees) });
      if (acHours > APPLIANCE_CUTS.acHoursLess) {
        cuts.push({ kind: "acHour", units: overCycle(setup.acs * AC_KW * APPLIANCE_CUTS.acHoursLess) });
      }
    }
  }

  if (recent.length) {
    const longShare = recent.filter((c) => c.energy.geyser === "long").length / recent.length;
    if (longShare > 0) cuts.push({ kind: "geyser", units: overCycle(longShare * (GEYSER_KWH.long - GEYSER_KWH.short)) });

    const heaterHours = mean(recent.map((c) => c.energy.heaterHours));
    if (heaterHours > 0) cuts.push({ kind: "heater", units: overCycle(HEATER_KW * Math.min(APPLIANCE_CUTS.heaterHoursLess, heaterHours)) });
  }

  return cuts;
}

// The bill a plan is about: the one with the latest period.
export function latestBill(bills: Bill[]): Bill | null {
  return bills.reduce<Bill | null>((latest, b) => (!latest || b.periodEnd > latest.periodEnd ? b : latest), null);
}

// Another bill already covers most of this one's period, e.g. a family member added it first.
export function overlappingBill(bills: Bill[], period: Pick<Bill, "periodStart" | "periodEnd">): Bill | undefined {
  const length = billDays(period);
  return bills.find((b) => {
    const start = b.periodStart > period.periodStart ? b.periodStart : period.periodStart;
    const end = b.periodEnd < period.periodEnd ? b.periodEnd : period.periodEnd;
    return daysBetween(start, end) + 1 > length / 2;
  });
}
