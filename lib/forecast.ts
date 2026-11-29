// The one place tips read the hourly air forecast from. Today it comes from Open-Meteo through
// /api/air; a custom forecasting model can replace it here without touching anything that reads it.

import { hourlyIndex } from "./aqi";
import type { AqiCategory, HourlyAir } from "./types";

export interface ForecastHour {
  time: string; // Local "YYYY-MM-DDTHH:00"
  aqi: number;
  category: AqiCategory;
  pm25: number | null; // ug/m3; exposure is compared on this when it's there
}

export interface ForecastLocation {
  lat: number | null;
  lng: number | null;
}

const CACHE_MS = 10 * 60_000;
const cache = new Map<string, { at: number; hours: Promise<ForecastHour[]> }>();

export function forecastFromHours(hours: HourlyAir[]): ForecastHour[] {
  return hours.flatMap((hour) => {
    const index = hourlyIndex(hour);
    if (!index) return [];
    const pm25 = hour.concentrations.pm25;
    return [{ time: hour.time, aqi: index.aqi, category: index.category, pm25: typeof pm25 === "number" ? pm25 : null }];
  });
}

// Hourly AQI for a place, past and next two days. Empty when the forecast is unavailable.
export function getHourlyForecast(location: ForecastLocation): Promise<ForecastHour[]> {
  const query = location.lat != null && location.lng != null ? `?lat=${location.lat}&lng=${location.lng}` : "";
  const hit = cache.get(query);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.hours;
  const hours = fetch(`/api/air${query}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((data: { hours?: HourlyAir[] } | null) => forecastFromHours(data?.hours ?? []))
    .catch(() => []);
  cache.set(query, { at: Date.now(), hours });
  return hours;
}
