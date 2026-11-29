import { describe, expect, it } from "vitest";
import { numbersIn, safeRephrase, sameFigures, validLines } from "./rephrase";

describe("rephrase guard", () => {
  it("normalises numbers", () => {
    expect(numbersIn("₹1,240.50 and 5.1 units, 18 days")).toEqual(["1240.5", "18", "5.1"]);
  });

  it("accepts rewording that keeps every figure", () => {
    expect(sameFigures("Keep below 5.1 units a day for the next 18 days.", "For the next 18 days, stay under 5.1 units daily.")).toBe(true);
  });

  it("rejects changed, dropped or added figures", () => {
    expect(sameFigures("~238 units, ~₹492 more", "~240 units, ~₹492 more")).toBe(false);
    expect(sameFigures("~238 units, ~₹492 more", "~238 units, more")).toBe(false);
    expect(sameFigures("~238 units", "~238 units, about 30% more")).toBe(false);
  });

  it("falls back line by line", () => {
    const originals = ["You're on track for ~238 units.", "Keep below 5.1 units a day."];
    expect(safeRephrase(originals, ["Heading for about 238 units.", "Stay under 6 units a day."])).toEqual([
      "Heading for about 238 units.",
      "Keep below 5.1 units a day.",
    ]);
    expect(safeRephrase(originals, "garbage")).toEqual(originals);
  });

  it("limits what can be sent", () => {
    expect(validLines(["a"])).toBe(true);
    expect(validLines([])).toBe(false);
    expect(validLines(Array(13).fill("a"))).toBe(false);
    expect(validLines(["a".repeat(301)])).toBe(false);
  });
});
