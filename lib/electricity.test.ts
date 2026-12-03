import { describe, expect, it } from "vitest";
import { electricitySplit, householdKwh } from "./footprint";
import type { EnergyLog, SetupAnswers } from "./types";

const setup = {
  people: 4,
  homeType: "flat",
  acs: 1,
  cooking: "induction",
} as SetupAnswers;

const day = (date: string, energy: Partial<EnergyLog>) => ({
  date,
  energy: { acDayHours: 0, acNight: "off", heaterHours: 0, geyser: "no", ...energy } as EnergyLog,
});

describe("electricity split", () => {
  const checkins = [
    day("2026-12-01", { acDayHours: 4, geyser: "long" }),
    day("2026-12-02", { acDayHours: 2 }),
    day("2026-11-30", { acDayHours: 10 }), // Last month: left out
  ];

  it("adds up to the same total the footprint uses", () => {
    const split = electricitySplit(checkins, setup, "2026-12");
    const total = split.reduce((sum, s) => sum + s.kwh, 0);
    expect(total).toBeCloseTo(householdKwh(checkins[0].energy, setup) + householdKwh(checkins[1].energy, setup));
    expect(split.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1);
  });

  it("lists what the home used, biggest first, and skips what it didn't", () => {
    const split = electricitySplit(checkins, setup, "2026-12");
    expect(split.map((s) => s.appliance)).toEqual(["base", "ac", "induction", "geyser"]); // No heater
    expect(split[1].kwh).toBeCloseTo(1.2 * 6); // 1 AC × 1.2 kW × 6 hours
  });

  it("is empty with no check-ins this month", () => {
    expect(electricitySplit(checkins, setup, "2027-01")).toEqual([]);
  });
});
