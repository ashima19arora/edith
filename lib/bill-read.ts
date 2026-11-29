// Checks what Gemini read off a bill. Anything missing, odd or out of range becomes null, so one
// bad field never blocks the units, which is all the footprint needs.

import type { BillDetails, Discom } from "./types";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export const BILL_PROMPT =
  "This is a photo or PDF of an Indian household electricity bill. Reply as JSON with these keys. " +
  "Use null for anything not printed on the bill; never guess or calculate a value. Amounts are in rupees, as plain numbers.\n" +
  '{"units": <units or kWh consumed in this billing period>, ' +
  '"period_start": "YYYY-MM-DD", "period_end": "YYYY-MM-DD", ' +
  '"discom": "BRPL" | "BYPL" | "TPDDL" | "NDMC" | "other" (BRPL = BSES Rajdhani, BYPL = BSES Yamuna, TPDDL = Tata Power-DDL), ' +
  '"category": <consumer category or tariff category as printed, e.g. "Domestic">, ' +
  '"sanctioned_load_kw": <sanctioned or contract load in kW>, ' +
  '"energy_charges": <energy charges for this period>, ' +
  '"fixed_charges": <fixed charges for this period>, ' +
  '"subsidy": <government subsidy taken off, as a positive amount>, ' +
  '"surcharges": <PPAC plus the 8% surcharge plus the pension trust surcharge, added together>, ' +
  '"electricity_tax": <electricity tax or duty>, ' +
  '"other_charges": <any other charges this period, added together>, ' +
  '"arrears": <arrears or previous balance; negative if it is a credit>, ' +
  '"total_payable": <net amount payable by the due date>, ' +
  '"due_date": "YYYY-MM-DD"}\n' +
  'If this isn\'t an electricity bill or you can\'t read the units, reply {"units": null}.';

const DISCOMS: Discom[] = ["BRPL", "BYPL", "TPDDL", "NDMC", "other"];
const AMOUNT_MAX = 500_000; // Rupees; far above any home's monthly bill

export interface BillRead {
  units: number;
  periodStart: string;
  periodEnd: string;
  details: BillDetails;
}

function validDate(value: unknown): value is string {
  return typeof value === "string" && DATE.test(value) && !Number.isNaN(Date.parse(value));
}

function amount(value: unknown, min = 0, max = AMOUNT_MAX): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}

function discomOf(value: unknown): Discom | null {
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  if (upper.includes("RAJDHANI")) return "BRPL";
  if (upper.includes("YAMUNA")) return "BYPL";
  if (upper.includes("TATA")) return "TPDDL";
  return DISCOMS.find((d) => d.toUpperCase() === upper) ?? null;
}

function textOf(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[^\p{L}\p{N} .,()/&-]/gu, "").trim().slice(0, 60);
  return clean || null;
}

// Null when the units or period can't be trusted: the caller then asks for the units by hand.
export function parseBillReply(reply: unknown): BillRead | null {
  if (!reply || typeof reply !== "object") return null;
  const r = reply as Record<string, unknown>;
  const units = Number(r.units);
  if (r.units === null || !Number.isFinite(units) || units <= 0 || units > 100_000) return null;
  if (!validDate(r.period_start) || !validDate(r.period_end)) return null;
  const length = (Date.parse(r.period_end) - Date.parse(r.period_start)) / DAY_MS;
  if (length < 0 || length > 120) return null;

  const due = validDate(r.due_date) ? r.due_date : null;
  const dueNear = due !== null && Math.abs(Date.parse(due) - Date.parse(r.period_end)) <= 90 * DAY_MS;

  return {
    units,
    periodStart: r.period_start,
    periodEnd: r.period_end,
    details: {
      discom: discomOf(r.discom),
      category: textOf(r.category),
      sanctionedLoadKw: amount(r.sanctioned_load_kw, 0.1, 100),
      energyCharges: amount(r.energy_charges),
      fixedCharges: amount(r.fixed_charges),
      subsidy: amount(typeof r.subsidy === "number" ? Math.abs(r.subsidy) : r.subsidy),
      surcharges: amount(r.surcharges),
      electricityTax: amount(r.electricity_tax),
      otherCharges: amount(r.other_charges, -AMOUNT_MAX),
      arrears: amount(r.arrears, -AMOUNT_MAX),
      totalPayable: amount(r.total_payable, -AMOUNT_MAX),
      dueDate: dueNear ? due : null,
    },
  };
}

// The same checks for details coming back from storage, which a user could have edited on device.
export function cleanDetails(value: unknown): BillDetails | undefined {
  if (!value || typeof value !== "object") return undefined;
  const d = value as Record<string, unknown>;
  return {
    discom: discomOf(d.discom),
    category: textOf(d.category),
    sanctionedLoadKw: amount(d.sanctionedLoadKw, 0.1, 100),
    energyCharges: amount(d.energyCharges),
    fixedCharges: amount(d.fixedCharges),
    subsidy: amount(d.subsidy),
    surcharges: amount(d.surcharges),
    electricityTax: amount(d.electricityTax),
    otherCharges: amount(d.otherCharges, -AMOUNT_MAX),
    arrears: amount(d.arrears, -AMOUNT_MAX),
    totalPayable: amount(d.totalPayable, -AMOUNT_MAX),
    dueDate: validDate(d.dueDate) ? d.dueDate : null,
  };
}
