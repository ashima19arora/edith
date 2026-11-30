// The EDITH forecast model's features, rebuilt exactly as ml/features.py builds them for training.
// lib/forecast-model.test.ts checks the two agree on real rows exported by the notebook.
// All times are IST hours written "YYYY-MM-DDTHH:00".

export type Series = Record<string, number | null | undefined>;

export interface TargetWeather {
  temperature_2m: number;
  relative_humidity_2m: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  precipitation: number;
  boundary_layer_height: number;
}

export interface FeatureInput {
  city: string;
  issueTime: string; // t: the latest hour with a station reading
  horizon: number; // h: 1..24
  observed: Series; // City-average station PM2.5 by hour, short gaps already filled
  openMeteo: Series; // Open-Meteo PM2.5 by hour, needs t and t + h
  weather: TargetWeather; // Forecast weather at t + h
}

export interface ModelSpec {
  features: string[]; // Order the model expects
  cities: string[];
  diwali: string[]; // "YYYY-MM-DD"
}

const LAGS = [1, 3, 6, 24];
const FESTIVAL_DAYS = 3;
const MAX_GAP_HOURS = 3;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

function toMs(time: string): number {
  return Date.parse(`${time}:00Z`); // Treated as a plain clock time; only differences matter
}

export function addHours(time: string, hours: number): string {
  return new Date(toMs(time) + hours * HOUR_MS).toISOString().slice(0, 13) + ":00";
}

function value(series: Series, time: string): number | null {
  const v = series[time];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// Mean of the last `hours` hours up to t, if at least half of them have readings (pandas min_periods).
function rollingMean(series: Series, t: string, hours: number): number | null {
  const present: number[] = [];
  for (let k = 0; k < hours; k++) {
    const v = value(series, addHours(t, -k));
    if (v !== null) present.push(v);
  }
  return present.length >= hours / 2 ? present.reduce((a, b) => a + b, 0) / present.length : null;
}

// Fills gaps of up to 3 hours between two readings with a straight line, as the notebook does.
export function fillShortGaps(series: Series, from: string, to: string): Series {
  const out: Series = { ...series };
  let lastTime: string | null = null;
  for (let t = from; t <= to; t = addHours(t, 1)) {
    const v = value(series, t);
    if (v === null) continue;
    if (lastTime) {
      const gap = (toMs(t) - toMs(lastTime)) / HOUR_MS - 1;
      if (gap > 0 && gap <= MAX_GAP_HOURS) {
        const start = value(series, lastTime)!;
        for (let i = 1; i <= gap; i++) out[addHours(lastTime, i)] = start + ((v - start) * i) / (gap + 1);
      }
    }
    lastTime = t;
  }
  return out;
}

function festival(targetDay: string, diwali: string[]): number {
  const day = Date.parse(`${targetDay}T00:00:00Z`);
  return diwali.some((d) => Math.abs(day - Date.parse(`${d}T00:00:00Z`)) <= FESTIVAL_DAYS * DAY_MS) ? 1 : 0;
}

// The feature vector in the model's order, or null when an input is missing (then EDITH falls back).
export function buildFeatures(input: FeatureInput, spec: ModelSpec): number[] | null {
  const t = input.issueTime;
  const target = addHours(t, input.horizon);
  const obsNow = value(input.observed, t);
  const omNow = value(input.openMeteo, t);
  const omTarget = value(input.openMeteo, target);
  if (obsNow === null || omNow === null || omTarget === null) return null;

  const date = new Date(toMs(target));
  const hour = date.getUTCHours();
  const month = date.getUTCMonth() + 1;
  const radians = (input.weather.wind_direction_10m * Math.PI) / 180;
  const named: Record<string, number | null> = {
    horizon: input.horizon,
    om_target: omTarget,
    om_now: omNow,
    obs_now: obsNow,
    ...Object.fromEntries(LAGS.map((k) => [`obs_lag${k}`, value(input.observed, addHours(t, -k))])),
    obs_mean6: rollingMean(input.observed, t, 6),
    obs_mean24: rollingMean(input.observed, t, 24),
    bias_now: obsNow - omNow,
    temperature_2m: input.weather.temperature_2m,
    relative_humidity_2m: input.weather.relative_humidity_2m,
    wind_speed_10m: input.weather.wind_speed_10m,
    precipitation: input.weather.precipitation,
    boundary_layer_height: input.weather.boundary_layer_height,
    wind_sin: Math.sin(radians),
    wind_cos: Math.cos(radians),
    hour,
    hour_sin: Math.sin((2 * Math.PI * hour) / 24),
    hour_cos: Math.cos((2 * Math.PI * hour) / 24),
    weekday: (date.getUTCDay() + 6) % 7, // Monday 0, as pandas
    month,
    month_sin: Math.sin((2 * Math.PI * month) / 12),
    month_cos: Math.cos((2 * Math.PI * month) / 12),
    festival: festival(target.slice(0, 10), spec.diwali),
    ...Object.fromEntries(spec.cities.map((c) => [`city_${c}`, c === input.city ? 1 : 0])),
  };

  const vector = spec.features.map((name) => named[name]);
  return vector.every((v): v is number => typeof v === "number" && Number.isFinite(v)) ? vector : null;
}
