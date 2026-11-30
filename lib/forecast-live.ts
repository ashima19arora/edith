// Server-only: fetches what EDITH's forecast model needs for one city, cached so each city is fetched
// at most every 30 minutes however many people open the app. Any failure returns null and the caller
// falls back to Open-Meteo's forecast.

import type { TargetWeather } from "./forecast-features";
import { addHours } from "./forecast-features";
import {
  cityAverage,
  freshIssueTime,
  MAX_READING_AGE_HOURS,
  predictNext24,
  type ModelCity,
  type ModelMeta,
  type Prediction,
} from "./forecast-edith";

const OPENAQ = "https://api.openaq.org/v3";
const STATION_CACHE_S = 30 * 60;
const AIR_CACHE_S = 15 * 60;
const TIME_LIMIT_MS = 8000; // The air screen shouldn't wait long for an optional improvement
const IST_OFFSET_MS = 5.5 * 3_600_000;

function istHour(utc: string): string {
  return new Date(Date.parse(utc) + IST_OFFSET_MS).toISOString().slice(0, 13) + ":00";
}

async function getJson(url: string, revalidate: number, headers?: Record<string, string>) {
  const response = await fetch(url, { headers, next: { revalidate }, signal: AbortSignal.timeout(TIME_LIMIT_MS) });
  if (!response.ok) throw new Error(`${url.split("?")[0]} returned ${response.status}`);
  return response.json();
}

// The last ~30 hours from each of the city's stations, averaged per hour, plus why any station failed.
async function stationReadings(city: ModelCity, key: string, now: string) {
  const failures: string[] = [];
  const fromUtc = new Date(Date.parse(`${addHours(now, -31)}:00Z`) - IST_OFFSET_MS).toISOString().slice(0, 19) + "Z";
  const perSensor = await Promise.all(
    city.sensors.map((id) =>
      getJson(`${OPENAQ}/sensors/${id}/hours?datetime_from=${fromUtc}&limit=100`, STATION_CACHE_S, { "X-API-Key": key })
        .then((data: { results?: { value: number; period?: { datetimeFrom?: { utc?: string } } }[] }) =>
          (data.results ?? []).flatMap((r) => (r.period?.datetimeFrom?.utc ? [{ time: istHour(r.period.datetimeFrom.utc), pm25: r.value }] : [])),
        )
        .catch((error: unknown) => {
          failures.push(error instanceof Error ? error.message : String(error));
          return []; // One station down doesn't stop the others
        }),
    ),
  );
  return { series: cityAverage(perSensor.flat()), failures };
}

async function cityOpenMeteo(city: ModelCity) {
  const data = await getJson(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${city.lat}&longitude=${city.lng}` +
      "&hourly=pm2_5&past_days=2&forecast_days=2&timezone=Asia%2FKolkata",
    AIR_CACHE_S,
  );
  const times: string[] = data.hourly.time;
  return Object.fromEntries(times.map((t, i) => [t, data.hourly.pm2_5[i] as number | null]));
}

const WEATHER_VARS = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m", "wind_direction_10m", "precipitation", "boundary_layer_height"] as const;

async function cityWeather(city: ModelCity): Promise<Record<string, TargetWeather>> {
  const data = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lng}` +
      `&hourly=${WEATHER_VARS.join(",")}&past_days=1&forecast_days=3&timezone=Asia%2FKolkata`,
    STATION_CACHE_S,
  );
  const out: Record<string, TargetWeather> = {};
  (data.hourly.time as string[]).forEach((t, i) => {
    const row = Object.fromEntries(WEATHER_VARS.map((v) => [v, data.hourly[v]?.[i]])) as unknown as TargetWeather;
    if (WEATHER_VARS.every((v) => typeof row[v] === "number")) out[t] = row;
  });
  return out;
}

export type LiveForecast = { predictions: Prediction[] } | { reason: string };

// EDITH's forecast for the next 24 hours in this city, or the reason it fell back to Open-Meteo. The reason
// goes out with the response, so a fallback can be explained without access to the server logs.
export async function liveModelForecast(
  city: ModelCity,
  meta: ModelMeta,
  score: (features: number[]) => number,
  now: string,
  key: string | undefined,
): Promise<LiveForecast> {
  if (!key) return { reason: "no OpenAQ key" };
  if (!meta.use_model) return { reason: "model did not beat Open-Meteo" };
  try {
    const [stations, openMeteo, weather] = await Promise.all([stationReadings(city, key, now), cityOpenMeteo(city), cityWeather(city)]);
    const predictions = predictNext24({ city, observed: stations.series, openMeteo, weather, now }, meta, score);
    if (predictions) return { predictions };
    const hours = Object.keys(stations.series).length;
    if (hours === 0) return { reason: `no station readings${stations.failures.length ? ` (${stations.failures[0]})` : ""}` };
    if (!freshIssueTime(stations.series, now)) return { reason: `latest station reading older than ${MAX_READING_AGE_HOURS} hours` };
    return { reason: `incomplete inputs (${hours} station hours, ${stations.failures.length} station requests failed)` };
  } catch (error) {
    return { reason: error instanceof Error ? error.message : "upstream error" };
  }
}
