import { describe, expect, it } from "vitest";
import {
  billDays,
  checkBill,
  computeBill,
  decodeBill,
  energyCharge,
  fixedCharge,
  latestBill,
  overlappingBill,
  planBill,
  ppacShareOf,
  surchargePct,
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

const noDetails: BillDetails = {
  discom: "BRPL",
  category: "Domestic",
  sanctionedLoadKw: 2,
  energyCharges: 1050,
  fixedCharges: 40,
  subsidy: 654,
  surcharges: 200,
  electricityTax: 54.5,
  otherCharges: null,
  arrears: null,
  totalPayable: 690.5,
  dueDate: "2026-10-15",
};

const september: Bill = { periodStart: "2026-09-01", periodEnd: "2026-09-30", units: 300, source: "photo", details: noDetails };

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

describe("tariff", () => {
  it("charges slab by slab", () => {
    expect(energyCharge(150)).toBe(450);
    expect(energyCharge(238)).toBe(771);
    expect(energyCharge(500)).toBe(2150);
    expect(energyCharge(1300)).toBe(600 + 900 + 2600 + 2800 + 800);
  });

  it("scales slabs to the bill's length", () => {
    // A 60-day bill gets twice the room in each slab.
    expect(energyCharge(400, 60)).toBe(1200);
  });

  it("charges the whole load at its band's rate", () => {
    expect(fixedCharge(2)).toBe(40);
    expect(fixedCharge(3)).toBe(150);
    expect(fixedCharge(5)).toBe(250);
    expect(fixedCharge(6)).toBe(600);
    expect(fixedCharge(30)).toBe(7500);
  });

  it("adds the 8% and 7% surcharges except for NDMC", () => {
    expect(surchargePct("BRPL")).toBe(15);
    expect(surchargePct(null)).toBe(15);
    expect(surchargePct("NDMC")).toBe(0);
  });

  it("applies the subsidy rule, including the cliff above the half-subsidy limit", () => {
    expect(computeBill(150, { loadKw: 2, discom: "BRPL" }).total).toBe(0);
    expect(computeBill(300, { loadKw: 2, discom: "BRPL" }).total).toBeCloseTo(654);
    expect(computeBill(400, { loadKw: 2, discom: "BRPL" }).total).toBeCloseTo(1048);
    expect(computeBill(401, { loadKw: 2, discom: "BRPL" }).total).toBeCloseTo(1855.8);
    expect(computeBill(300, { loadKw: 2, discom: "BRPL", subsidy: false }).total).toBeCloseTo(1308);
  });

  it("works out last bill's PPAC share from what's left after the fixed surcharges", () => {
    // 200 printed - 15% of 1090 = 36.5 PPAC, over 1090.
    expect(ppacShareOf(noDetails)).toBeCloseTo(36.5 / 1090);
    expect(ppacShareOf(undefined)).toBe(0);
    expect(ppacShareOf({ ...noDetails, surcharges: 10 })).toBe(0);
  });
});

describe("decode", () => {
  it("lists only the printed charges, in bill order", () => {
    expect(decodeBill(noDetails).map((l) => l.key)).toEqual([
      "energyCharges",
      "fixedCharges",
      "surcharges",
      "electricityTax",
      "subsidy",
      "totalPayable",
    ]);
    expect(decodeBill(undefined)).toEqual([]);
  });
});

describe("check", () => {
  it("passes a bill that matches the tariff and adds up", () => {
    const rows = Object.fromEntries(checkBill(september).map((r) => [r.key, r.status]));
    expect(rows).toEqual({
      energyCharges: "ok",
      fixedCharges: "ok",
      surcharges: "unchecked",
      electricityTax: "estimate",
      subsidy: "estimate",
      totalPayable: "ok",
    });
  });

  it("flags a wrong energy charge and says what was expected", () => {
    const row = checkBill({ ...september, details: { ...noDetails, energyCharges: 1200, totalPayable: 840.5 } })[0];
    expect(row).toMatchObject({ key: "energyCharges", status: "differs", printed: 1200, expected: 1050 });
  });

  it("allows small rounding differences", () => {
    expect(checkBill({ ...september, details: { ...noDetails, energyCharges: 1053 } })[0].status).toBe("ok");
  });

  it("flags a total the parts don't add up to", () => {
    const total = checkBill({ ...september, details: { ...noDetails, totalPayable: 900 } }).find((r) => r.key === "totalPayable");
    expect(total).toMatchObject({ status: "differs", reason: "partsMissing", expected: 690.5 });
  });

  it("flags surcharges below the 15% the schedule sets", () => {
    const row = checkBill({ ...september, details: { ...noDetails, surcharges: 50 } }).find((r) => r.key === "surcharges");
    expect(row).toMatchObject({ status: "differs", reason: "belowFloor" });
  });

  it("can't check fixed charges without the load", () => {
    const row = checkBill({ ...september, details: { ...noDetails, sanctionedLoadKw: null } }).find((r) => r.key === "fixedCharges");
    expect(row).toMatchObject({ status: "unchecked", reason: "noLoad" });
  });

  it("never marks an unverified rule as wrong", () => {
    const rows = checkBill({ ...september, details: { ...noDetails, subsidy: 5, electricityTax: 999, totalPayable: null } });
    expect(rows.filter((r) => r.status === "differs")).toEqual([]);
  });

  it("has nothing to check on a typed-in bill", () => {
    expect(checkBill({ ...september, source: "manual", details: undefined })).toEqual([]);
  });
});

describe("plan", () => {
  const bill: Bill = { periodStart: "2026-09-01", periodEnd: "2026-09-30", units: 240, source: "manual" };

  it("projects from the last bill and finds the limit it's heading over", () => {
    const plan = planBill({ bill, checkins: [], setup, today: "2026-10-13", calibration: 1 });
    expect(plan).toMatchObject({ cycleStart: "2026-10-01", cycleEnd: "2026-10-30", remaining: 18, soFar: 96, projected: 240 });
    expect(plan.limit).toEqual({ units: 200, kind: "free" });
    expect(plan.over).toBe(40);
    expect(plan.extraInr).toBeCloseTo(492);
    expect(plan.dailyTarget).toBeCloseTo(104 / 18);
    expect(plan.cuts).toEqual([]);
  });

  it("offers AC cuts from setup and says whether they get under the limit", () => {
    const plan = planBill({ bill, checkins: [], setup: { ...setup, acs: 1 }, today: "2026-10-13", calibration: 1 });
    expect(plan.cuts.map((c) => c.kind)).toEqual(["acSetting", "acHour"]);
    expect(plan.cuts[0].units).toBeCloseTo(1.2 * 5 * 0.24 * 18);
    expect(plan.cuts[1].units).toBeCloseTo(1.2 * 18);
    expect(plan.cuts.every((c) => c.inr > 0)).toBe(true);
    expect(plan.cutsGetUnder).toBe(true);
  });

  it("uses this cycle's check-ins once there are three", () => {
    const checkins = ["2026-10-01", "2026-10-02", "2026-10-03"].map((d) => checkin(d, { geyser: "long" }));
    const plan = planBill({ bill, checkins, setup, today: "2026-10-13", calibration: 1 });
    // 7.5 kWh a day logged (6 base + 1.5 geyser), the other 9 days at the bill's 8.
    expect(plan.soFar).toBeCloseTo(94.5);
    expect(plan.projected).toBeCloseTo(229.5);
    expect(plan.checkinDays).toBe(3);
    expect(plan.cuts).toEqual([expect.objectContaining({ kind: "geyser", units: 18 })]);
    expect(plan.cutsGetUnder).toBe(false);
  });

  it("reports room under the next limit", () => {
    const plan = planBill({ bill: { ...bill, units: 150 }, checkins: [], setup, today: "2026-10-13", calibration: 1 });
    expect(plan.limit).toEqual({ units: 200, kind: "free" });
    expect(plan.over).toBe(-50);
    expect(plan.extraInr).toBe(0);
  });

  it("rolls forward to the current cycle and marks an old bill", () => {
    const plan = planBill({ bill, checkins: [], setup, today: "2026-12-20", calibration: 1 });
    expect(plan.cycleStart).toBe("2026-11-30");
    expect(plan.stale).toBe(true);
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
