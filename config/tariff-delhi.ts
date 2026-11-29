// Delhi domestic electricity tariff and the Delhi government subsidy, used by lib/bill.ts.
//
// To update: change the numbers below and the "checked" line next to them. Every value says where it
// came from. `verified: false` marks a value no official page was found for, and Check (lib/bill.ts)
// only reports a mismatch against verified values. Unverified ones are used for estimates only.

export interface Slab {
  upTo: number | null; // Units a month; null for the top slab
  rate: number; // Rupees per unit
}

export interface FixedBand {
  upToKw: number | null; // Sanctioned load; null for the top band
  perKw: number; // Rupees per kW of sanctioned load per month
}

export const DELHI_TARIFF = {
  // Source: DERC, "Electricity Tariff Schedule for FY 2021-22, BRPL, BYPL, TPDDL & NDMC", item 1.1
  // Domestic individual connections, applicable from 1 October 2021.
  // https://www.bsesdelhi.com/documents/55701/92678/Tariff_Schedule_for_FY_2021_22.pdf
  // Also annexed to the DERC press note: https://www.derc.gov.in/sites/default/files/Press%20Release%202022%20Eng%2030.09.2021.pdf
  // Checked 29 Nov 2026. DERC's tariff order page listed nothing newer than true-up orders, and
  // secondary sites quote the same rates for 2025-26, so this is taken as still in force. Confirm
  // against the next DERC tariff order.
  scheduleName: "DERC tariff schedule FY 2021-22 (from 1 Oct 2021)",
  verified: true,

  // Applied slab by slab (telescopic). The schedule lists the slabs; the slab-by-slab reading is
  // how DISCOM bills show it, not stated in the schedule itself.
  slabs: [
    { upTo: 200, rate: 3.0 },
    { upTo: 400, rate: 4.5 },
    { upTo: 800, rate: 6.5 },
    { upTo: 1200, rate: 7.0 },
    { upTo: null, rate: 8.0 },
  ] satisfies Slab[],

  // Per kW of sanctioned load per month, charged on the whole load at the band's rate (note 1: on
  // sanctioned load for domestic consumers).
  fixed: [
    { upToKw: 2, perKw: 20 },
    { upToKw: 5, perKw: 50 },
    { upToKw: 15, perKw: 100 },
    { upToKw: 25, perKw: 200 },
    { upToKw: null, perKw: 250 },
  ] satisfies FixedBand[],

  // Note 7 of the same schedule: for BRPL, BYPL and TPDDL, on basic fixed + energy charges only.
  deficitSurchargePct: 8,
  pensionSurchargePct: 7,
  surchargeDiscoms: ["BRPL", "BYPL", "TPDDL"],

  // Assumption, not from the schedule: slabs and fixed charges are per month, so a bill for a
  // different number of days is scaled by days / 30.
  daysPerMonth: 30,
};

// PPAC (power purchase adjustment) changes by DISCOM and by quarter, and no current official figure
// was found. It isn't predicted: projections reuse the share it took of the last bill.
export const PPAC = { verified: false };

// Electricity tax. The schedule (note 14) says taxes are extra but gives no rate. 5% on energy +
// fixed charges is what secondary sites report; no official page was found. Checked 29 Nov 2026.
export const ELECTRICITY_TAX = { pct: 5, verified: false };

// Delhi government domestic subsidy. No official notification could be read; this is how news and
// calculator sites describe it (e.g. https://www.oneindia.com/india/delhi-power-subsidy-aadhaar-now-mandatory-to-get-free-electricity-benefits-8233949.html).
// Checked 29 Nov 2026. It needs a yearly opt-in, and its renewal for 2026-27 wasn't confirmed.
export const DELHI_SUBSIDY = {
  verified: false,
  freeUpTo: 200, // Units a month: the whole bill is covered
  halfUpTo: 400, // Units a month: half the bill is covered, up to the cap
  halfCap: 800, // Rupees
};
