import { describe, expect, it } from "vitest";
import { cleanDetails, parseBillReply } from "./bill-read";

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
      subsidy: -400,
      surcharges: 160.5,
      electricity_tax: 46,
      other_charges: 0,
      arrears: -20,
      total_payable: 707.5,
      due_date: "2026-10-15",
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
        subsidy: 400,
        surcharges: 160.5,
        electricityTax: 46,
        otherCharges: 0,
        arrears: -20,
        totalPayable: 707.5,
        dueDate: "2026-10-15",
      },
    });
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

  it("rejects bills without trustworthy units or dates", () => {
    expect(parseBillReply({ units: null })).toBeNull();
    expect(parseBillReply({ ...base, units: -5 })).toBeNull();
    expect(parseBillReply({ ...base, units: 200_000 })).toBeNull();
    expect(parseBillReply({ ...base, period_start: "September" })).toBeNull();
    expect(parseBillReply({ ...base, period_start: "2026-10-30" })).toBeNull();
    expect(parseBillReply("nope")).toBeNull();
  });

  it("strips anything odd from the category", () => {
    expect(parseBillReply({ ...base, category: "Domestic {LT} <x>" })?.details.category).toBe("Domestic LT x");
    expect(parseBillReply({ ...base, category: "   " })?.details.category).toBeNull();
  });
});

describe("cleanDetails", () => {
  it("re-checks stored details", () => {
    expect(cleanDetails(null)).toBeUndefined();
    expect(cleanDetails({ discom: "BRPL", energyCharges: 771, sanctionedLoadKw: -1 })).toMatchObject({
      discom: "BRPL",
      energyCharges: 771,
      sanctionedLoadKw: null,
      dueDate: null,
    });
  });
});
