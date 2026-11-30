import { connection, NextResponse, type NextRequest } from "next/server";
import { headlineAqi, parseOpenMeteo, pm25Mean } from "@/lib/aqi";
import { DELHI } from "@/lib/factors";
import { applyPredictions, nearestModelCity, type ModelMeta } from "@/lib/forecast-edith";
import { liveModelForecast } from "@/lib/forecast-live";
import meta from "@/lib/forecast-meta.json";
import { score } from "@/lib/forecast-model.js";

const FORECAST_META = meta as ModelMeta;
import { nowIST } from "@/lib/time";

function coordinate(value: string | null, limit: number, fallback: number): number {
  const number = value === null ? NaN : Number(value);
  // Two decimals is about a kilometre: close enough for air, and nearby users share a cache entry.
  return Number.isFinite(number) && Math.abs(number) <= limit ? Math.round(number * 100) / 100 : fallback;
}

// Rough city from the visitor's IP address, which Vercel adds to each request. India only.
function ipPlace(request: NextRequest) {
  const { headers } = request;
  const lat = Number(headers.get("x-vercel-ip-latitude") ?? NaN);
  const lng = Number(headers.get("x-vercel-ip-longitude") ?? NaN);
  const city = headers.get("x-vercel-ip-city");
  if (headers.get("x-vercel-ip-country") !== "IN" || !city || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  try {
    return { lat, lng, place: decodeURIComponent(city) };
  } catch {
    return null;
  }
}

// Current air for a location, defaulting to Delhi. Responses are cached for 15 minutes.
export async function GET(request: NextRequest) {
  await connection();
  const params = request.nextUrl.searchParams;
  const nearby = params.has("nearby") ? ipPlace(request) : null;
  const lat = coordinate(nearby ? String(nearby.lat) : params.get("lat"), 90, DELHI.lat);
  const lng = coordinate(nearby ? String(nearby.lng) : params.get("lng"), 180, DELHI.lng);

  try {
    const url =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}` +
      "&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone" +
      "&past_days=14&forecast_days=2&timezone=Asia%2FKolkata";
    const response = await fetch(url, { next: { revalidate: 900 } });
    if (!response.ok) throw new Error(`Air API returned ${response.status}`);

    const hours = parseOpenMeteo(await response.json());
    const now = nowIST().time;
    const nowIndex = hours.findIndex((h) => h.time === now);
    const result = headlineAqi(hours, nowIndex);
    if (!result) throw new Error("Not enough air data");

    // EDITH's own model replaces the next 24 hours' PM2.5 near a city it was trained on, when stations
    // have fresh readings. The headline above uses past hours only, so it is never changed by this.
    const city = nearestModelCity(lat, lng, FORECAST_META);
    const live = city ? await liveModelForecast(city, FORECAST_META, score, now, process.env.OPENAQ_API_KEY) : null;
    const future = live && "predictions" in live ? live.predictions.filter((p) => p.time > now) : [];
    const forecastReason = !city ? "no trained city within 50 km" : live && "reason" in live ? live.reason : undefined;

    return NextResponse.json({
      aqi: result.aqi,
      category: result.category,
      mainPollutant: result.mainPollutant,
      pm25Mean: pm25Mean(hours, nowIndex),
      hours: future.length ? applyPredictions(hours, future) : hours,
      forecastSource: future.length ? "edith" : "standard",
      ...(future.length && { forecastImprovement: FORECAST_META.metrics.improvement_live }),
      ...(!future.length && forecastReason && { forecastReason }), // Why the standard forecast was used
      ...(nearby && { place: nearby.place }),
    });
  } catch {
    return NextResponse.json({ error: "Air data unavailable" }, { status: 503 });
  }
}
