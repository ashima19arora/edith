// Delhi domestic electricity tariff, taxes and the Delhi government subsidy, used by lib/bill.ts.
//
// To update: change the numbers below and the "Checked" line next to them. Every value says where it
// came from. Anything a new tariff order changes is in this one file.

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
  // Still in force: BSES's Citizen's Charter, with a sample bill for Feb–Mar 2025, quotes this same
  // schedule (tariff order dated 30 Sep 2021). https://www.bsesdelhi.com/documents/55701/92585/citizens-charter.pdf
  // Checked 29 Nov 2026. DERC's tariff order page (https://www.derc.gov.in/tarriff-orders) lists no newer order.
  scheduleName: "DERC tariff schedule FY 2021-22, still in force",

  // Applied slab by slab, with each slab's size prorated by the days billed in each calendar month
  // (Citizen's Charter, "200/total days in month x days in use").
  slabs: [
    { upTo: 200, rate: 3.0 },
    { upTo: 400, rate: 4.5 },
    { upTo: 800, rate: 6.5 },
    { upTo: 1200, rate: 7.0 },
    { upTo: null, rate: 8.0 },
  ] satisfies Slab[],

  // Per kW of sanctioned load per month, on the whole load at the band's rate (schedule note 1).
  fixed: [
    { upToKw: 2, perKw: 20 },
    { upToKw: 5, perKw: 50 },
    { upToKw: 15, perKw: 100 },
    { upToKw: 25, perKw: 200 },
    { upToKw: null, perKw: 250 },
  ] satisfies FixedBand[],

  // Schedule note 7: for BRPL, BYPL and TPDDL, on basic fixed + energy charges only.
  deficitSurchargePct: 8,
  pensionSurchargePct: 7,
  surchargeDiscoms: ["BRPL", "BYPL", "TPDDL"],
};

// Electricity tax. BSES Citizen's Charter, "Your electricity bill", item 7: "levied at 5% on (Energy
// Charges + surcharge on Energy Charges + PPAC on Energy Charges)". Levied under MCD bye-laws, so
// it's checked for the three DISCOMs only, not NDMC. Checked 29 Nov 2026.
export const ELECTRICITY_TAX = { pct: 5 };

// PPAC (power purchase adjustment) is set by DERC from time to time and differs by DISCOM, so it
// isn't kept here. It's read off each bill; plans reuse the last bill's rate. Charter item 5: on
// fixed and energy charges.

// Delhi government domestic subsidy.
// - Power Department, GNCTD, FY 2025-26 solar guide: "100% electricity subsidy" up to 200 units,
//   "Existing electricity subsidy up to 800/month" for 201-400, and "not available where gross
//   consumption exceeds 400 units/month". https://solar.delhi.gov.in/public/assets/solar/for-more-information.pdf
// - BSES Rajdhani FAQ (Power Dept order F.11(111)/2012/Power/Vol-III/1417-1427, 20 Apr 2020): the
//   Rs 800 is applied on the total current bill including PPAC, tax and surcharges, and both limits
//   are prorated by days billed. https://www.bsesdelhi.com/web/brpl/faq
// - Economic Survey of Delhi 2023-24: voluntary, only for consumers who opt in, from 1 Oct 2022.
// Checked 29 Nov 2026. Renewal for FY 2026-27 not found yet, so plans only count it when the last
// bill actually showed a subsidy.
export const DELHI_SUBSIDY = {
  freeUpTo: 200, // Units a month: the whole current bill is covered
  capUpTo: 400, // Units a month: up to the cap is covered
  cap: 800, // Rupees a month
};
