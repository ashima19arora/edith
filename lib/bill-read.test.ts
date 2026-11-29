import { describe, expect, it } from "vitest";
import { cleanDetails, dateOf, jsonOf, parseBillReply } from "./bill-read";

const base = { units: 238, period_start: "2026-09-01", period_end: "2026-09-30" };

describe("parseBillReply", () => {
  it("reads every printed field", () => {
    const read = parseBillReply({
      ...base,
      discom: "BSES Rajdhani",
      category: "Domestic",
      sanctioned_load_kw: 3,
      energy_charges: "₹771.00",
      fixed_charges: 150,
      ppac: "Rs. 92.10",
      deficit_surcharge: 73.68,
      pension_surcharge: 64.47,
      electricity_tax: 46,
      other_charges: 0,
      subsidy: -800,
      arrears: -20,
      total_payable: 707.5,
      due_date: "15-10-2026",
    });
    expect(read).toEqual({
      units: 238,
      periodStart: "2026-09-01",
      periodEnd: "2026-09-30",
      details: {
        discom: "BRPL",
        category: "Domestic",
        sanctionedLoadKw: 3,
        energyCharges: 771,
        fixedCharges: 150,
        ppac: 92.1,
        deficitSurcharge: 73.68,
        pensionSurcharge: 64.47,
        electricityTax: 46,
        otherCharges: 0,
        subsidy: 800,
        arrears: -20,
        totalPayable: 707.5,
        dueDate: "2026-10-15",
      },
    });
  });

  it("reads units written with their unit", () => {
    expect(parseBillReply({ ...base, units: "238 kWh" })?.units).toBe(238);
    expect(parseBillReply({ ...base, units: "1,240 Units" })?.units).toBe(1240);
  });

  it("reads the date formats Indian bills print", () => {
    expect(dateOf("2026-09-01")).toBe("2026-09-01");
    expect(dateOf("01-09-2026")).toBe("2026-09-01");
    expect(dateOf("01/09/26")).toBe("2026-09-01");
    expect(dateOf("1 Sep 2026")).toBe("2026-09-01");
    expect(dateOf("01-SEP-2026")).toBe("2026-09-01");
    expect(dateOf("15 October, 2026")).toBe("2026-10-15");
    expect(dateOf("31-02-2026")).toBeNull();
    expect(dateOf("September")).toBeNull();
  });

  it("keeps the units when the dates can't be read, for the caller to place", () => {
    expect(parseBillReply({ ...base, period_start: "September" })).toMatchObject({ units: 238, periodStart: null, periodEnd: null });
    expect(parseBillReply({ ...base, period_start: "2026-10-30" })).toMatchObject({ periodStart: null, periodEnd: null });
  });

  it("keeps the units when the other fields are missing or odd", () => {
    const read = parseBillReply({ ...base, sanctioned_load_kw: 900, energy_charges: "lots", due_date: "2030-01-01", discom: "Acme" });
    expect(read?.units).toBe(238);
    expect(read?.details).toMatchObject({ sanctionedLoadKw: null, energyCharges: null, dueDate: null, discom: null, fixedCharges: null });
  });

  it("maps DISCOM names", () => {
    expect(parseBillReply({ ...base, discom: "BSES Yamuna Power Ltd" })?.details.discom).toBe("BYPL");
    expect(parseBillReply({ ...base, discom: "Tata Power-DDL" })?.details.discom).toBe("TPDDL");
    expect(parseBillReply({ ...base, discom: "ndmc" })?.details.discom).toBe("NDMC");
  });

  it("rejects replies without trustworthy units", () => {
    expect(parseBillReply({ units: null })).toBeNull();
    expect(parseBillReply({ ...base, units: -5 })).toBeNull();
    expect(parseBillReply({ ...base, units: 200_000 })).toBeNull();
    expect(parseBillReply({ ...base, units: "about 200" })).toBeNull();
    expect(parseBillReply("nope")).toBeNull();
  });

  it("unwraps a reply sent as a list", () => {
    expect(parseBillReply([base])?.units).toBe(238);
  });

  it("strips anything odd from the category", () => {
    expect(parseBillReply({ ...base, category: "Domestic {LT} <x>" })?.details.category).toBe("Domestic LT x");
    expect(parseBillReply({ ...base, category: "   " })?.details.category).toBeNull();
  });
});

describe("jsonOf", () => {
  it("reads JSON with or without a code fence", () => {
    expect(jsonOf('{"units": 1}')).toEqual({ units: 1 });
    expect(jsonOf('```json\n{"units": 1}\n```')).toEqual({ units: 1 });
  });
});

describe("cleanDetails", () => {
  it("re-checks stored details", () => {
    expect(cleanDetails(null)).toBeUndefined();
    expect(cleanDetails({ discom: "BRPL", energyCharges: 771, sanctionedLoadKw: -1, dueDate: "2026-10-15" })).toMatchObject({
      discom: "BRPL",
      energyCharges: 771,
      sanctionedLoadKw: null,
      ppac: null,
      dueDate: "2026-10-15",
    });
  });
});
