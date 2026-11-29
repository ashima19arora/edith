import { describe, expect, it } from "vitest";
import {
  billDays,
  checkBill,
  computeBill,
  decodeBill,
  electricityTax,
  energyCharge,
  fixedCharge,
  latestBill,
  monthShare,
  overlappingBill,
  planBill,
  ppacRateOf,
  subsidyFor,
} from "./bill";
import type { Bill, BillDetails, Checkin, EnergyLog, SetupAnswers } from "./types";

const setup: SetupAnswers = {
  location: { lat: 28.6, lng: 77, area: "Dwarka" },
  people: 4,
  homeType: "flat",
  pets: { dog: 0, cat: 0, bird: 0, other: 0 },
  extraCare: ["none"],
  trip: { kind: "office", kmOneWay: 10, daysPerWeek: 5, mode: "metro" },
  outdoorBlocks: [],
  exercise: "no",
  acs: 0,
  acHoursBand: "4-6",
  cooking: "lpg",
  cylinderLasts: "2",
  purifier: "no",
  billBand: null,
  diet: "veg",
  nonVegFrequency: "rarely",
  ordersPerWeek: "none",
  flights: { domestic: "0", international: "0" },
};

// A real-shaped BRPL bill for 300 units in September at 2 kW, with PPAC at 10%.
const details: BillDetails = {
  discom: "BRPL",
  category: "Domestic",
  sanctionedLoadKw: 2,
  energyCharges: 1050,
  fixedCharges: 40,
  ppac: 109,
  deficitSurcharge: 87.2,
  pensionSurcharge: 76.3,
  electricityTax: 61.95,
  otherCharges: null,
  subsidy: 800,
  arrears: null,
  totalPayable: 624.45,
  dueDate: "2026-10-15",
};

const september: Bill = { periodStart: "2026-09-01", periodEnd: "2026-09-30", units: 300, source: "photo", details };

function checkin(date: string, energy: Partial<EnergyLog>): Checkin {
  return {
    date,
    meals: [],
    trips: [],
    energy: { acDayHours: 0, acNight: "off", heaterHours: 0, geyser: "no", ...energy },
    deliveries: { food: 0, grocery: 0, parcel: 0 },
    outdoorBlocks: [],
    missionStatus: null,
    co2Breakdown: { electricity: 0, cooking: 0, travel: 0, food: 0, deliveries: 0, oneOffs: 0 },
    livesKept: 5,
  };
}

const statuses = (bill: Bill) => Object.fromEntries(checkBill(bill).map((r) => [r.key, r.status]));

describe("tariff", () => {
  it("prorates by the days in each calendar month", () => {
    expect(monthShare("2026-09-01", "2026-09-30")).toBeCloseTo(1);
    expect(monthShare("2026-02-01", "2026-02-28")).toBeCloseTo(1);
    expect(monthShare("2026-01-17", "2026-02-15")).toBeCloseTo(15 / 31 + 15 / 28);
  });

  it("charges slab by slab, with prorated slabs", () => {
    expect(energyCharge(150)).toBe(450);
    expect(energyCharge(238)).toBe(771);
    expect(energyCharge(500)).toBe(2150);
    expect(energyCharge(1300)).toBe(600 + 900 + 2600 + 2800 + 800);
    expect(energyCharge(400, 2)).toBe(1200);
  });

  it("charges the whole load at its band's rate", () => {
    expect(fixedCharge(2)).toBe(40);
    expect(fixedCharge(3)).toBe(150);
    expect(fixedCharge(5)).toBe(250);
    expect(fixedCharge(6)).toBe(600);
    expect(fixedCharge(30)).toBe(7500);
  });

  it("taxes energy, its 8% surcharge and its share of PPAC at 5%", () => {
    expect(electricityTax(1050, 40, 109, "BRPL")).toBeCloseTo(61.95);
    expect(electricityTax(1050, 40, 109, "NDMC")).toBe(0);
  });

  it("covers the whole bill up to 200 units and up to Rs 800 up to 400", () => {
    expect(subsidyFor(200, 700)).toBe(700);
    expect(subsidyFor(300, 1424)).toBe(800);
    expect(subsidyFor(300, 500)).toBe(500);
    expect(subsidyFor(401, 1900)).toBe(0);
    expect(subsidyFor(205, 700, 31 / 30)).toBe(700); // A longer bill gets a bigger free limit
  });

  it("adds it all up", () => {
    expect(computeBill(150, { loadKw: 2, discom: "BRPL", subsidy: true }).total).toBe(0);
    expect(computeBill(300, { loadKw: 2, discom: "BRPL", ppacRate: 0.1, subsidy: true }).total).toBeCloseTo(624.45);
    expect(computeBill(300, { loadKw: 2, discom: "BRPL", ppacRate: 0.1 }).total).toBeCloseTo(1424.45);
    expect(computeBill(401, { loadKw: 2, discom: "BRPL", subsidy: true }).total).toBeCloseTo(1859.826);
    expect(computeBill(300, { loadKw: 2, discom: "NDMC" }).total).toBe(1090);
  });

  it("reads PPAC's rate off a bill", () => {
    expect(ppacRateOf(details)).toBeCloseTo(0.1);
    expect(ppacRateOf(undefined)).toBe(0);
    expect(ppacRateOf({ ...details, ppac: null })).toBe(0);
  });
});

describe("decode", () => {
  it("lists only the printed charges, in bill order", () => {
    expect(decodeBill(details).map((l) => l.key)).toEqual([
      "energyCharges",
      "fixedCharges",
      "ppac",
      "deficitSurcharge",
      "pensionSurcharge",
      "electricityTax",
      "subsidy",
      "totalPayable",
    ]);
    expect(decodeBill(undefined)).toEqual([]);
  });
});

describe("check", () => {
  it("passes a correct bill line by line", () => {
    expect(statuses(september)).toEqual({
      energyCharges: "ok",
      fixedCharges: "ok",
      ppac: "info",
      deficitSurcharge: "ok",
      pensionSurcharge: "ok",
      electricityTax: "ok",
      subsidy: "ok",
      totalPayable: "ok",
    });
  });

  it("flags a wrong line and says what was expected", () => {
    const row = checkBill({ ...september, details: { ...details, energyCharges: 1200 } })[0];
    expect(row).toMatchObject({ key: "energyCharges", status: "differs", printed: 1200, expected: 1050 });
  });

  it("allows small rounding differences", () => {
    expect(statuses({ ...september, details: { ...details, energyCharges: 1053, totalPayable: 625 } }).energyCharges).toBe("ok");
  });

  it("accepts a whole-month amount for a bill that isn't a calendar month", () => {
    // 15 Jan - 15 Feb prorates to a bit over a month; a DISCOM billing a flat month still matches.
    const bill: Bill = { ...september, periodStart: "2026-01-15", periodEnd: "2026-02-14", details: { ...details, totalPayable: null } };
    expect(statuses(bill).energyCharges).toBe("ok");
  });

  it("flags a total the parts don't add up to", () => {
    const total = checkBill({ ...september, details: { ...details, totalPayable: 900 } }).find((r) => r.key === "totalPayable");
    expect(total).toMatchObject({ status: "differs", reason: "partsMissing" });
  });

  it("explains a missing subsidy as not opted in, not as an error", () => {
    const row = checkBill({ ...september, details: { ...details, subsidy: null, totalPayable: null } }).find((r) => r.key === "subsidy");
    expect(row).toMatchObject({ status: "info", reason: "notOptedIn", expected: 800 });
  });

  it("skips what doesn't apply to NDMC, and fixed charges without a load", () => {
    const rows = statuses({ ...september, details: { ...details, discom: "NDMC", sanctionedLoadKw: null, totalPayable: null } });
    expect(rows.deficitSurcharge).toBeUndefined();
    expect(rows.electricityTax).toBeUndefined();
    expect(rows.fixedCharges).toBe("info");
  });

  it("has nothing to check on a typed-in bill", () => {
    expect(checkBill({ ...september, source: "manual", details: undefined })).toEqual([]);
  });
});

describe("plan", () => {
  const bill: Bill = { periodStart: "2026-09-01", periodEnd: "2026-09-30", units: 240, source: "manual" };
  const today = "2026-10-13";

  it("projects the cycle and the limit it's heading over", () => {
    const plan = planBill({ bill, checkins: [], setup, today, calibration: 1 })!;
    const share = monthShare("2026-10-01", "2026-10-30");
    expect(plan).toMatchObject({ cycleStart: "2026-10-01", cycleEnd: "2026-10-30", remaining: 18, soFar: 96, projected: 240, subsidy: "assumed" });
    expect(plan.limit).toEqual({ units: 200 * share, nominal: 200, kind: "free" });
    expect(plan.over).toBeCloseTo(240 - 200 * share);
    expect(plan.projectedInr).toBeCloseTo(computeBill(240, { share, subsidy: true }).total);
    expect(plan.extraInr).toBeCloseTo(plan.projectedInr); // Under the free limit the bill would be 0
    expect(plan.dailyTarget).toBeCloseTo((200 * share - 96) / 18);
    expect(plan.cuts).toEqual([]);
  });

  it("uses the full tariff when the last bill had no subsidy", () => {
    const plan = planBill({ bill: { ...september, units: 240, details: { ...details, subsidy: 0 } }, checkins: [], setup, today, calibration: 1 })!;
    expect(plan.subsidy).toBe("no");
    expect(plan.limit?.kind).toBe("slab");
  });

  it("offers AC tips from setup and says whether they get under the limit", () => {
    const plan = planBill({ bill, checkins: [], setup: { ...setup, acs: 1 }, today, calibration: 1 })!;
    expect(plan.cuts.map((c) => c.kind)).toEqual(["acSetting", "acHour"]);
    expect(plan.cuts[0].units).toBeCloseTo(1.2 * 5 * 0.24 * 18);
    expect(plan.cuts[1].units).toBeCloseTo(1.2 * 18);
    expect(plan.cuts.every((c) => c.inr > 0)).toBe(true);
    expect(plan.cutsGetUnder).toBe(true);
  });

  it("uses this cycle's check-ins once there are three", () => {
    const checkins = ["2026-10-01", "2026-10-02", "2026-10-03"].map((d) => checkin(d, { geyser: "long" }));
    const plan = planBill({ bill, checkins, setup, today, calibration: 1 })!;
    // 7.5 kWh a day logged (6 base + 1.5 geyser), the other 9 days at the bill's 8.
    expect(plan.soFar).toBeCloseTo(94.5);
    expect(plan.projected).toBeCloseTo(229.5);
    expect(plan.checkinDays).toBe(3);
    expect(plan.cuts).toEqual([expect.objectContaining({ kind: "geyser", units: 18 })]);
    expect(plan.cutsGetUnder).toBe(false);
  });

  it("reports room under the next limit", () => {
    const plan = planBill({ bill: { ...bill, units: 150 }, checkins: [], setup, today, calibration: 1 })!;
    expect(plan.limit?.kind).toBe("free");
    expect(plan.over).toBeLessThan(0);
    expect(plan.extraInr).toBe(0);
    expect(plan.dailyTarget).toBeNull(); // 50 under is far from the limit: no target to nag about
  });

  it("moves on one cycle, but won't plan from an old bill", () => {
    expect(planBill({ bill, checkins: [], setup, today: "2026-11-05", calibration: 1 })?.cycleStart).toBe("2026-10-31");
    expect(planBill({ bill, checkins: [], setup, today: "2026-12-20", calibration: 1 })).toBeNull();
  });
});

describe("bills", () => {
  it("picks the latest and spots one the household already has", () => {
    const october: Bill = { periodStart: "2026-10-01", periodEnd: "2026-10-31", units: 200, source: "manual" };
    expect(latestBill([september, october])).toBe(october);
    expect(latestBill([])).toBeNull();
    expect(overlappingBill([september], { periodStart: "2026-09-03", periodEnd: "2026-10-02" })).toBe(september);
    expect(overlappingBill([september], { periodStart: "2026-09-25", periodEnd: "2026-10-24" })).toBeUndefined();
    expect(billDays(september)).toBe(30);
  });
});
