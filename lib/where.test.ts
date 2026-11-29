import { describe, expect, it } from "vitest";
import { airPlace, type Here } from "./where";

const home = { lat: 28.59, lng: 77.04, area: "Dwarka" };
const near: Here = { lat: 28.63, lng: 77.22, name: "Connaught Place", at: 0 }; // About 18 km away
const jaipur: Here = { lat: 26.91, lng: 75.79, name: "Jaipur", at: 0 };

describe("airPlace", () => {
  it("uses home exactly as before without a current spot", () => {
    expect(airPlace(home, null, false)).toMatchObject({ lat: 28.59, lng: 77.04, area: "Dwarka", away: false });
  });

  it("stays on home when you're within 25 km", () => {
    expect(airPlace(home, near, false)).toMatchObject({ area: "Dwarka", away: false, showingHome: false });
  });

  it("shows the air where you are when you're far from home", () => {
    expect(airPlace(home, jaipur, false)).toMatchObject({ lat: 26.91, lng: 75.79, area: "Jaipur", away: true, homeArea: "Dwarka" });
  });

  it("lets you look at home's air while away", () => {
    expect(airPlace(home, jaipur, true)).toMatchObject({ lat: 28.59, area: "Dwarka", away: true, showingHome: true, hereName: "Jaipur" });
  });

  it("names an unnamed spot plainly", () => {
    expect(airPlace(home, { ...jaipur, name: null }, false).area).toBe("your location");
  });

  it("falls back to home when home has no coordinates", () => {
    expect(airPlace({ lat: null, lng: null, area: "Delhi" }, jaipur, false)).toMatchObject({ area: "Delhi", away: false });
  });
});
