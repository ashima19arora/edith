// Fetches the air for a user, keeping the last good reading so a failed request doesn't blank the screen.

import type { AqiCategory, HourlyAir } from "./types";

export interface AirData {
  aqi: number;
  category: AqiCategory;
  mainPollutant: string;
  pm25Mean: number | null;
  forecastSource?: "edith" | "standard"; // Whose numbers the next 24 hours are
  forecastImprovement?: number; // EDITH model's tested error reduction vs Open-Meteo, 0-1
  hours: HourlyAir[];
}

export interface AirResult {
  air: AirData | null;
  staleAt: number | null; // When the reading was taken, if this is an old one
}

const AIR_KEY = "edith.lastAir";

// One backup per place (to about a kilometre), so a failed request never shows another city's air.
function lastGoodAir(place: string): { air: AirData; at: number; place?: string } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(AIR_KEY) ?? "null");
    return saved && (saved.place ?? "") === place ? saved : null;
  } catch {
    return null;
  }
}

// Pass setup for home's air, or an AirPlace from lib/where for the air where you are.
export async function loadAir(place: { location: { lat: number | null; lng: number | null } }): Promise<AirResult> {
  const { lat, lng } = place.location;
  const query = lat != null && lng != null ? `?lat=${lat}&lng=${lng}` : "";
  const placeKey = lat != null && lng != null ? `${lat.toFixed(2)},${lng.toFixed(2)}` : "";
  try {
    const response = await fetch(`/api/air${query}`);
    if (!response.ok) throw new Error("Air unavailable");
    const air = (await response.json()) as AirData;
    try {
      localStorage.setItem(AIR_KEY, JSON.stringify({ air, at: Date.now(), place: placeKey }));
    } catch {
      // Storage full: the fresh reading still works, there's just no backup
    }
    return { air, staleAt: null };
  } catch {
    const saved = lastGoodAir(placeKey);
    return { air: saved?.air ?? null, staleAt: saved?.at ?? null };
  }
}
