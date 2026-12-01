// EDITH's own PM2.5 forecast: when to use it, and how to run it. Pure functions; the network calls live
// in lib/forecast-live.ts. Whenever a rule here says no, EDITH shows Open-Meteo's forecast exactly as before.

import { straightLineKm } from "./distance";
import { addHours, buildFeatures, fillShortGaps, type ModelSpec, type Series, type TargetWeather } from "./forecast-features";
import type { HourlyAir } from "./types";

export const MAX_CITY_KM = 50; // The model only knows the cities it was trained on
// OpenAQ's CPCB feed arrives about 5-6 hours late (checked 30 Nov 2026), so readings up to 8 hours old are
// used. The forecast is issued from that reading, so the hours people see are 6-24 hours ahead for the
// model, the range FORECAST_META.metrics.improvement_live was measured on.
export const MAX_READING_AGE_HOURS = 8;
export const HORIZON_HOURS = 24;
const VALID_PM25 = { min: 0, max: 1000 }; // Same cleaning as the notebook: outside this is a sensor fault

export interface ModelCity {
  name: string;
  lat: number;
  lng: number;
  sensors: number[];
}

export interface ModelMeta extends Omit<ModelSpec, "cities"> {
  cities: ModelCity[];
  use_model: boolean;
  metrics: { improvement_vs_open_meteo: number; improvement_live: number };
}

export type ForecastSource = "edith" | "standard";

export interface Prediction {
  time: string;
  pm25: number;
}

export function nearestModelCity(lat: number | null, lng: number | null, meta: Pick<ModelMeta, "cities">): ModelCity | null {
  if (lat == null || lng == null) return null;
  let best: { city: ModelCity; km: number } | null = null;
  for (const city of meta.cities) {
    const km = straightLineKm(lat, lng, city.lat, city.lng);
    if (km <= MAX_CITY_KM && (!best || km < best.km)) best = { city, km };
  }
  return best?.city ?? null;
}

// One value per IST hour: the mean of the city's stations, after dropping impossible readings.
export function cityAverage(readings: { time: string; pm25: number }[]): Series {
  const sums: Record<string, { total: number; count: number }> = {};
  for (const r of readings) {
    if (!(r.pm25 > VALID_PM25.min && r.pm25 <= VALID_PM25.max)) continue;
    const slot = (sums[r.time] ??= { total: 0, count: 0 });
    slot.total += r.pm25;
    slot.count += 1;
  }
  return Object.fromEntries(Object.entries(sums).map(([time, { total, count }]) => [time, total / count]));
}

// The latest hour with a reading, if it's recent enough to forecast from.
export function freshIssueTime(observed: Series, now: string): string | null {
  for (let age = 0; age <= MAX_READING_AGE_HOURS; age++) {
    const t = addHours(now, -age);
    const v = observed[t];
    if (typeof v === "number" && Number.isFinite(v)) return t;
  }
  return null;
}

export interface ModelInputs {
  city: ModelCity;
  observed: Series; // City average by IST hour, raw (gaps are filled here)
  openMeteo: Series; // Open-Meteo PM2.5 at the city centre by IST hour
  weather: Record<string, TargetWeather>; // Forecast weather by IST hour
  now: string; // Current IST hour
}

// All 24 hours issued from hour t, or null if any input is missing for any of them.
function forecastFrom(t: string, inputs: ModelInputs, observed: Series, spec: ModelSpec, score: (features: number[]) => number) {
  const predictions: Prediction[] = [];
  for (let h = 1; h <= HORIZON_HOURS; h++) {
    const target = addHours(t, h);
    const weather = inputs.weather[target];
    if (!weather) return null;
    const features = buildFeatures({ city: inputs.city.name, issueTime: t, horizon: h, observed, openMeteo: inputs.openMeteo, weather }, spec);
    if (!features) return null;
    predictions.push({ time: target, pm25: Math.max(0, score(features)) });
  }
  return predictions;
}

// The next 24 hours from EDITH's model, or null if no recent hour has everything it needs. Issued from the
// latest hour with complete inputs, stepping back (within the 8-hour limit) past one whose lags fall in a gap.
export function predictNext24(inputs: ModelInputs, meta: ModelMeta, score: (features: number[]) => number): Prediction[] | null {
  if (!meta.use_model) return null;
  const observed = fillShortGaps(inputs.observed, addHours(inputs.now, -36), inputs.now);
  const spec: ModelSpec = { ...meta, cities: meta.cities.map((c) => c.name) };
  for (let age = 0; age <= MAX_READING_AGE_HOURS; age++) {
    const t = addHours(inputs.now, -age);
    if (typeof observed[t] !== "number") continue;
    const predictions = forecastFrom(t, inputs, observed, spec, score);
    if (predictions) return predictions;
  }
  return null;
}

// Open-Meteo's hours with PM2.5 replaced by EDITH's forecast where there is one. Other pollutants stay,
// so the hourly AQI is worked out from the same mix as before.
export function applyPredictions(hours: HourlyAir[], predictions: Prediction[]): HourlyAir[] {
  const byTime = new Map(predictions.map((p) => [p.time, p.pm25]));
  return hours.map((h) => (byTime.has(h.time) ? { ...h, concentrations: { ...h.concentrations, pm25: byTime.get(h.time)! } } : h));
}
