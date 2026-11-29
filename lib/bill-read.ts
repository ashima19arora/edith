// Checks what Gemini read off a bill. Anything missing, odd or out of range becomes null, so one
// bad field never blocks the units, which is all the footprint needs.

import type { BillDetails, Discom } from "./types";

const DAY_MS = 86_400_000;

export const BILL_PROMPT =
  "This is a photo or PDF of an Indian household electricity bill. Reply as JSON with these keys. " +
  "Use null for anything not printed on the bill; never guess or calculate a value. Amounts are in rupees, as plain numbers. " +
  "Use the amounts for this billing period, not the previous one.\n" +
  '{"units": <units or kWh billed for this period>, ' +
  '"period_start": "YYYY-MM-DD", "period_end": "YYYY-MM-DD" (the reading dates or billing period), ' +
  '"discom": "BRPL" | "BYPL" | "TPDDL" | "NDMC" | "other" (BRPL = BSES Rajdhani, BYPL = BSES Yamuna, TPDDL = Tata Power-DDL), ' +
  '"category": <tariff category as printed, e.g. "Domestic">, ' +
  '"sanctioned_load_kw": <sanctioned or contract load in kW>, ' +
  '"energy_charges": <energy charges>, ' +
  '"fixed_charges": <fixed charges>, ' +
  '"ppac": <PPAC or power purchase adjustment charges>, ' +
  '"deficit_surcharge": <the 8% surcharge, sometimes called surcharge or regulatory surcharge>, ' +
  '"pension_surcharge": <pension trust surcharge>, ' +
  '"electricity_tax": <electricity tax or duty>, ' +
  '"other_charges": <any other charges this period, added together>, ' +
  '"subsidy": <government subsidy taken off, as a positive amount>, ' +
  '"arrears": <arrears or previous balance; negative if it is a credit>, ' +
  '"total_payable": <net amount payable by the due date>, ' +
  '"due_date": "YYYY-MM-DD"}\n' +
  'If this isn\'t an electricity bill or you can\'t read the units, reply {"units": null}.';

const DISCOMS: Discom[] = ["BRPL", "BYPL", "TPDDL", "NDMC", "other"];
const AMOUNT_MAX = 500_000; // Rupees; far above any home's monthly bill
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export interface BillRead {
  units: number;
  periodStart: string | null; // Null when the dates couldn't be read; the caller picks the likely month
  periodEnd: string | null;
  details: BillDetails;
}

function iso(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  if (year < 2000 || year > 2100) return null;
  return date.toISOString().slice(0, 10);
}

// YYYY-MM-DD, and the day-first forms Indian bills print: 01-09-2026, 01/09/26, 01-Sep-2026, 1 Sep 2026.
export function dateOf(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  let m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = text.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/);
  if (m) return iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  m = text.match(/^(\d{1,2})[-/. ]?([a-z]{3})[a-z]*[-/.,' ]*(\d{2}|\d{4})$/);
  if (m && MONTHS.includes(m[2])) return iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], MONTHS.indexOf(m[2]) + 1, +m[1]);
  return null;
}

function amount(value: unknown, min = 0, max = AMOUNT_MAX): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/[₹,\s]|rs\.?|inr/gi, ""));
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}

// Units can come back as "238 kWh" or "238.00".
function unitsOf(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return null;
  const m = value.replace(/,/g, "").match(/^\s*(\d+(?:\.\d+)?)\s*(kwh|units?)?\s*$/i);
  return m ? Number(m[1]) : null;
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

function detailsOf(r: Record<string, unknown>, periodEnd: string | null): BillDetails {
  const due = dateOf(r.due_date ?? r.dueDate);
  const dueNear = due !== null && (periodEnd === null || Math.abs(Date.parse(due) - Date.parse(periodEnd)) <= 90 * DAY_MS);
  const subsidy = amount(typeof r.subsidy === "number" ? Math.abs(r.subsidy) : r.subsidy);
  return {
    discom: discomOf(r.discom),
    category: textOf(r.category),
    sanctionedLoadKw: amount(r.sanctioned_load_kw ?? r.sanctionedLoadKw, 0.1, 100),
    energyCharges: amount(r.energy_charges ?? r.energyCharges),
    fixedCharges: amount(r.fixed_charges ?? r.fixedCharges),
    ppac: amount(r.ppac),
    deficitSurcharge: amount(r.deficit_surcharge ?? r.deficitSurcharge),
    pensionSurcharge: amount(r.pension_surcharge ?? r.pensionSurcharge),
    electricityTax: amount(r.electricity_tax ?? r.electricityTax),
    otherCharges: amount(r.other_charges ?? r.otherCharges, -AMOUNT_MAX),
    subsidy,
    arrears: amount(r.arrears, -AMOUNT_MAX),
    totalPayable: amount(r.total_payable ?? r.totalPayable, -AMOUNT_MAX),
    dueDate: dueNear ? due : null,
  };
}

// Null when the units can't be trusted: the caller then asks for them by hand.
export function parseBillReply(reply: unknown): BillRead | null {
  const r = Array.isArray(reply) ? reply[0] : reply; // Sometimes the JSON comes wrapped in a list
  if (!r || typeof r !== "object") return null;
  const record = r as Record<string, unknown>;
  const units = unitsOf(record.units);
  if (units === null || !Number.isFinite(units) || units <= 0 || units > 100_000) return null;

  let start = dateOf(record.period_start);
  let end = dateOf(record.period_end);
  const length = start && end ? (Date.parse(end) - Date.parse(start)) / DAY_MS : NaN;
  if (!(length >= 0 && length <= 120)) start = end = null; // Missing or impossible: let the caller choose

  return { units, periodStart: start, periodEnd: end, details: detailsOf(record, end) };
}

// Gemini sometimes wraps its JSON in a code fence despite being asked not to.
export function jsonOf(text: string): unknown {
  return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
}

// The same checks for details coming back from storage.
export function cleanDetails(value: unknown): BillDetails | undefined {
  if (!value || typeof value !== "object") return undefined;
  const d = value as Record<string, unknown>;
  const details = detailsOf(d, null);
  return { ...details, dueDate: dateOf(d.dueDate) };
}
