// The bill decoder: Decode, Check and Plan. Every figure here is worked out from the bill and
// config/tariff-delhi.ts; the words live in lib/labels.ts, and Gemini may only rephrase them.

import { APPLIANCE_CUTS } from "@/config/appliances";
import { DELHI_SUBSIDY, DELHI_TARIFF, ELECTRICITY_TAX } from "@/config/tariff-delhi";
import { AC_HOURS_BAND, AC_KW, AC_NIGHT_HOURS, GEYSER_KWH, HEATER_KW } from "./factors";
import { householdKwh, isWinter } from "./footprint";
import type { Bill, BillDetails, Checkin, Discom, SetupAnswers } from "./types";

const DAY_MS = 86_400_000;

// Placeholder: load assumed for estimates when the bill doesn't show it. The common smallest band.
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

function monthFactor(days: number): number {
  return days / DELHI_TARIFF.daysPerMonth;
}

// --- The tariff ---

export function energyCharge(units: number, days = DELHI_TARIFF.daysPerMonth): number {
  const factor = monthFactor(days);
  let charge = 0;
  let below = 0;
  for (const slab of DELHI_TARIFF.slabs) {
    const top = slab.upTo === null ? Infinity : slab.upTo * factor;
    if (units > below) charge += (Math.min(units, top) - below) * slab.rate;
    below = top;
  }
  return charge;
}

export function fixedCharge(loadKw: number, days = DELHI_TARIFF.daysPerMonth): number {
  const band = DELHI_TARIFF.fixed.find((b) => b.upToKw === null || loadKw <= b.upToKw)!;
  return loadKw * band.perKw * monthFactor(days);
}

function hasSurcharges(discom: Discom | null | undefined): boolean {
  // NDMC isn't charged them; when the DISCOM is unknown, assume one of the three that are.
  return discom == null || discom === "other" || DELHI_TARIFF.surchargeDiscoms.includes(discom);
}

export function surchargePct(discom: Discom | null | undefined): number {
  return hasSurcharges(discom) ? DELHI_TARIFF.deficitSurchargePct + DELHI_TARIFF.pensionSurchargePct : 0;
}

// The share of the bill subsidy for a given gross amount. Unverified rule; see the config.
export function subsidyFor(units: number, gross: number, days = DELHI_TARIFF.daysPerMonth): number {
  const factor = monthFactor(days);
  if (units <= DELHI_SUBSIDY.freeUpTo * factor) return gross;
  if (units <= DELHI_SUBSIDY.halfUpTo * factor) return Math.min(gross / 2, DELHI_SUBSIDY.halfCap * factor);
  return 0;
}

export interface BillOptions {
  loadKw?: number | null;
  days?: number;
  discom?: Discom | null;
  ppacShare?: number; // PPAC as a share of energy + fixed, taken from a real bill
  subsidy?: boolean;
}

export interface ComputedBill {
  energy: number;
  fixed: number;
  surcharges: number; // Including PPAC
  tax: number;
  subsidy: number;
  total: number;
}

export function computeBill(units: number, options: BillOptions = {}): ComputedBill {
  const days = options.days ?? DELHI_TARIFF.daysPerMonth;
  const energy = energyCharge(units, days);
  const fixed = fixedCharge(options.loadKw ?? DEFAULT_LOAD_KW, days);
  const base = energy + fixed;
  const surcharges = base * (surchargePct(options.discom) / 100 + (options.ppacShare ?? 0));
  const tax = base * (ELECTRICITY_TAX.pct / 100);
  const gross = base + surcharges + tax;
  const subsidy = options.subsidy === false ? 0 : subsidyFor(units, gross, days);
  return { energy, fixed, surcharges, tax, subsidy, total: gross - subsidy };
}

// PPAC on the last bill as a share of its energy + fixed charges, or 0 when it can't be told.
export function ppacShareOf(details: BillDetails | undefined): number {
  if (!details || details.energyCharges === null || details.fixedCharges === null || details.surcharges === null) return 0;
  const base = details.energyCharges + details.fixedCharges;
  if (base <= 0) return 0;
  const ppac = details.surcharges - base * (surchargePct(details.discom) / 100);
  return Math.min(1, Math.max(0, ppac / base));
}

function optionsFor(bill: Bill, days = billDays(bill)): BillOptions {
  return {
    loadKw: bill.details?.sanctionedLoadKw ?? null,
    days,
    discom: bill.details?.discom ?? null,
    ppacShare: ppacShareOf(bill.details),
  };
}

// --- Decode ---

export type ChargeKey =
  | "energyCharges"
  | "fixedCharges"
  | "surcharges"
  | "electricityTax"
  | "otherCharges"
  | "subsidy"
  | "arrears"
  | "totalPayable";

const CHARGE_ORDER: ChargeKey[] = [
  "energyCharges",
  "fixedCharges",
  "surcharges",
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

export type CheckStatus = "ok" | "differs" | "estimate" | "unchecked";

export interface CheckRow {
  key: "energyCharges" | "fixedCharges" | "surcharges" | "electricityTax" | "subsidy" | "totalPayable";
  printed: number;
  expected: number | null;
  status: CheckStatus;
  reason?: "noLoad" | "ppac" | "unverified" | "partsMissing" | "belowFloor";
}

function compare(printed: number, expected: number): CheckStatus {
  return Math.abs(printed - expected) <= tolerance(expected) ? "ok" : "differs";
}

// Recomputes what it can. Only lines set by the verified tariff can be "differs"; the rest are
// shown as estimates, so an unconfirmed rule never accuses a bill of being wrong.
export function checkBill(bill: Bill): CheckRow[] {
  const d = bill.details;
  if (!d) return [];
  const days = billDays(bill);
  const rows: CheckRow[] = [];

  if (d.energyCharges !== null) {
    const expected = energyCharge(bill.units, days);
    rows.push({ key: "energyCharges", printed: d.energyCharges, expected, status: compare(d.energyCharges, expected) });
  }

  if (d.fixedCharges !== null) {
    if (d.sanctionedLoadKw !== null) {
      const expected = fixedCharge(d.sanctionedLoadKw, days);
      rows.push({ key: "fixedCharges", printed: d.fixedCharges, expected, status: compare(d.fixedCharges, expected) });
    } else {
      rows.push({ key: "fixedCharges", printed: d.fixedCharges, expected: null, status: "unchecked", reason: "noLoad" });
    }
  }

  if (d.surcharges !== null && d.energyCharges !== null && d.fixedCharges !== null) {
    // The 8% + 7% are fixed by the schedule; PPAC on top changes every quarter, so only a floor is known.
    const floor = (d.energyCharges + d.fixedCharges) * (surchargePct(d.discom) / 100);
    const below = d.surcharges < floor - tolerance(floor);
    rows.push({
      key: "surcharges",
      printed: d.surcharges,
      expected: floor,
      status: below ? "differs" : "unchecked",
      reason: below ? "belowFloor" : "ppac",
    });
  }

  if (d.electricityTax !== null && d.energyCharges !== null && d.fixedCharges !== null) {
    const expected = (d.energyCharges + d.fixedCharges) * (ELECTRICITY_TAX.pct / 100);
    rows.push({ key: "electricityTax", printed: d.electricityTax, expected, status: "estimate", reason: "unverified" });
  }

  if (d.subsidy !== null) {
    const gross = [d.energyCharges, d.fixedCharges, d.surcharges, d.electricityTax].reduce<number>((sum, v) => sum + (v ?? 0), 0);
    const expected = subsidyFor(bill.units, gross, days);
    rows.push({ key: "subsidy", printed: d.subsidy, expected, status: "estimate", reason: "unverified" });
  }

  if (d.totalPayable !== null && d.energyCharges !== null && d.fixedCharges !== null) {
    // Plain arithmetic: do the printed parts add up to the printed total?
    const parts =
      d.energyCharges + d.fixedCharges + (d.surcharges ?? 0) + (d.electricityTax ?? 0) + (d.otherCharges ?? 0) + (d.arrears ?? 0) - (d.subsidy ?? 0);
    const status = compare(d.totalPayable, parts);
    rows.push({ key: "totalPayable", printed: d.totalPayable, expected: parts, status, reason: status === "differs" ? "partsMissing" : undefined });
  }

  return rows;
}

// --- Plan ---

export type LimitKind = "free" | "half" | "slab";

export interface Limit {
  units: number;
  kind: LimitKind;
}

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
  limit: Limit | null;
  over: number; // Projected units above the limit; negative means under it
  extraInr: number; // What going over costs; 0 when under
  dailyTarget: number | null; // Units a day to stay at or under the limit, null if out of reach
  cuts: Cut[];
  cutsUnits: number;
  cutsInr: number; // All the cuts together, which can differ from adding each one's saving
  cutsGetUnder: boolean;
  checkinDays: number;
  stale: boolean; // The latest bill is more than a cycle old
}

export interface PlanInput {
  bill: Bill; // The latest bill
  checkins: Checkin[];
  setup: SetupAnswers;
  today: string;
  calibration: number; // From currentCalibration, so check-in estimates match this home's bills
}

function limitsFor(days: number): Limit[] {
  const factor = monthFactor(days);
  const slabEdges = DELHI_TARIFF.slabs
    .map((s) => s.upTo)
    .filter((u): u is number => u !== null && u !== DELHI_SUBSIDY.freeUpTo && u !== DELHI_SUBSIDY.halfUpTo);
  return [
    { units: DELHI_SUBSIDY.freeUpTo * factor, kind: "free" as const },
    { units: DELHI_SUBSIDY.halfUpTo * factor, kind: "half" as const },
    ...slabEdges.map((u) => ({ units: u * factor, kind: "slab" as const })),
  ].sort((a, b) => a.units - b.units);
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function planBill({ bill, checkins, setup, today, calibration }: PlanInput): Plan {
  const days = Math.min(35, Math.max(25, billDays(bill)));
  let cycleStart = addDays(bill.periodEnd, 1);
  let cycles = 0;
  while (daysBetween(cycleStart, today) >= days) {
    cycleStart = addDays(cycleStart, days);
    cycles += 1;
  }
  const cycleEnd = addDays(cycleStart, days - 1);
  const elapsed = Math.max(0, daysBetween(cycleStart, today)); // Days fully gone, not counting today
  const remaining = days - elapsed;

  const inCycle = checkins.filter((c) => c.date >= cycleStart && c.date < today);
  const logged = inCycle.map((c) => householdKwh(c.energy, setup) * calibration);
  const billRate = bill.units / billDays(bill);
  const soFar = logged.reduce((a, b) => a + b, 0) + Math.max(0, elapsed - logged.length) * billRate;
  const rate = logged.length >= 3 ? mean(logged) : billRate;
  const projected = soFar + rate * remaining;

  const options = { ...optionsFor(bill, days), days };
  const cost = (units: number) => computeBill(Math.max(0, units), options).total;

  // The lowest limit still within reach that the cycle is heading over; else the next one above.
  const limits = limitsFor(days);
  const limit = limits.find((l) => soFar < l.units && projected > l.units) ?? limits.find((l) => l.units >= projected) ?? null;
  const over = limit ? projected - limit.units : 0;
  const extraInr = limit && over > 0 ? cost(projected) - cost(limit.units) : 0;
  const dailyTarget = limit && remaining > 0 && soFar < limit.units ? (limit.units - soFar) / remaining : null;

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
    limit,
    over,
    extraInr,
    dailyTarget,
    cuts,
    cutsUnits,
    cutsInr: cuts.length ? cost(projected) - cost(projected - cutsUnits) : 0,
    cutsGetUnder: !!limit && over > 0 && projected - cutsUnits <= limit.units,
    checkinDays: inCycle.length,
    stale: cycles >= 2,
  };
}

// Cuts that fit this home, from setup and how the recent check-ins say the appliances are used.
function cutsFor(setup: SetupAnswers, recent: Checkin[], today: string, calibration: number, remaining: number): Omit<Cut, "inr">[] {
  const cuts: Omit<Cut, "inr">[] = [];
  const perDay = (kwh: number) => kwh * calibration * remaining;

  if (setup.acs > 0) {
    const acHours = recent.length
      ? mean(recent.map((c) => c.energy.acDayHours + AC_NIGHT_HOURS[c.energy.acNight]))
      : isWinter(today) ? 0 : AC_HOURS_BAND[setup.acHoursBand];
    const acKwh = setup.acs * AC_KW * acHours;
    if (acKwh > 0) {
      const degrees = APPLIANCE_CUTS.acSuggestedSetting - APPLIANCE_CUTS.acUsualSetting;
      cuts.push({ kind: "acSetting", units: perDay(acKwh * APPLIANCE_CUTS.acSavingPerDegree * degrees) });
      if (acHours > APPLIANCE_CUTS.acHoursLess) {
        cuts.push({ kind: "acHour", units: perDay(setup.acs * AC_KW * APPLIANCE_CUTS.acHoursLess) });
      }
    }
  }

  if (recent.length) {
    const longShare = recent.filter((c) => c.energy.geyser === "long").length / recent.length;
    if (longShare > 0) cuts.push({ kind: "geyser", units: perDay(longShare * (GEYSER_KWH.long - GEYSER_KWH.short)) });

    const heaterHours = mean(recent.map((c) => c.energy.heaterHours));
    if (heaterHours > 0) cuts.push({ kind: "heater", units: perDay(HEATER_KW * Math.min(APPLIANCE_CUTS.heaterHoursLess, heaterHours)) });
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
