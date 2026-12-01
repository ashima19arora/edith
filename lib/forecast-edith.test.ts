import { describe, expect, it } from "vitest";
import { addHours, buildFeatures, fillShortGaps, type TargetWeather } from "./forecast-features";
import {
  applyPredictions,
  cityAverage,
  freshIssueTime,
  nearestModelCity,
  predictNext24,
  type ModelMeta,
} from "./forecast-edith";

const delhi = { name: "Delhi", lat: 28.6139, lng: 77.209, sensors: [1, 2] };
const mumbai = { name: "Mumbai", lat: 19.076, lng: 72.8777, sensors: [3] };
const FEATURES = [
  "horizon", "om_target", "om_now", "obs_now", "obs_lag1", "obs_lag3", "obs_lag6", "obs_lag24", "obs_mean6", "obs_mean24",
  "bias_now", "temperature_2m", "relative_humidity_2m", "wind_speed_10m", "precipitation", "boundary_layer_height",
  "wind_sin", "wind_cos", "hour", "hour_sin", "hour_cos", "weekday", "month", "month_sin", "month_cos", "festival",
  "city_Delhi", "city_Mumbai",
];
const meta: ModelMeta = {
  cities: [delhi, mumbai],
  features: FEATURES,
  diwali: ["2026-11-08"],
  use_model: true,
  metrics: { improvement_vs_open_meteo: 0.3, improvement_live: 0.28 },
};
// A stand-in model: Open-Meteo for the target hour plus the bias seen now, so results are easy to check.
const score = (f: number[]) => f[FEATURES.indexOf("om_target")] + f[FEATURES.indexOf("bias_now")];

const NOW = "2026-11-20T10:00";
const weather: TargetWeather = {
  temperature_2m: 18, relative_humidity_2m: 70, wind_speed_10m: 4, wind_direction_10m: 90, precipitation: 0, boundary_layer_height: 300,
};

function hourly(from: string, hours: number, value: (i: number) => number | null) {
  return Object.fromEntries(Array.from({ length: hours }, (_, i) => [addHours(from, i), value(i)]));
}

const observed = hourly(addHours(NOW, -30), 31, () => 200); // Up to and including now
const openMeteo = hourly(addHours(NOW, -30), 60, () => 150);
const weatherByHour = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [addHours(NOW, i - 10), weather]));
const inputs = { city: delhi, observed, openMeteo, weather: weatherByHour, now: NOW };

describe("when EDITH uses its own model", () => {
  it("only near a city it was trained on", () => {
    expect(nearestModelCity(28.59, 77.04, meta)?.name).toBe("Delhi"); // Dwarka, ~18 km
    expect(nearestModelCity(28.98, 77.7, meta)).toBeNull(); // Meerut, ~60 km
    expect(nearestModelCity(null, null, meta)).toBeNull();
    expect(nearestModelCity(19.2, 72.97, meta)?.name).toBe("Mumbai");
  });

  it("forecasts 24 hours from a fresh reading", () => {
    const predictions = predictNext24(inputs, meta, score)!;
    expect(predictions).toHaveLength(24);
    expect(predictions[0]).toEqual({ time: "2026-11-20T11:00", pm25: 200 }); // 150 + (200 - 150)
    expect(predictions[23].time).toBe("2026-11-21T10:00");
  });

  it("forecasts from a reading up to 8 hours old (OpenAQ runs ~6 hours late), but not older", () => {
    const lagging = hourly(addHours(NOW, -30), 25, () => 200); // Last reading 6 hours ago
    expect(predictNext24({ ...inputs, observed: lagging }, meta, score)?.[0].time).toBe("2026-11-20T05:00");
    const stale = hourly(addHours(NOW, -30), 21, () => 200); // Last reading 10 hours ago
    expect(predictNext24({ ...inputs, observed: stale }, meta, score)).toBeNull();
  });

  it("falls back when anything it needs is missing", () => {
    expect(predictNext24({ ...inputs, weather: {} }, meta, score)).toBeNull();
    expect(predictNext24({ ...inputs, openMeteo: {} }, meta, score)).toBeNull();
    expect(predictNext24({ ...inputs, observed: {} }, meta, score)).toBeNull();
    // Six hours ago missing for a long stretch: the 6-hour lag can't be built
    const holed = { ...observed, ...hourly(addHours(NOW, -9), 6, () => null) };
    expect(predictNext24({ ...inputs, observed: holed }, meta, score)).toBeNull();
  });

  it("steps back to the latest hour whose inputs are complete", () => {
    // The newest reading's 24-hours-ago value falls in a gap, but the hour before it is complete.
    const gappy = { ...observed, ...hourly(addHours(NOW, -28), 5, () => null) }; // 28 to 24 hours ago missing
    const predictions = predictNext24({ ...inputs, observed: gappy }, meta, score)!;
    // Issue hours 0-4 hours ago all have their 24-hours-ago reading in the gap; 5 hours ago is the first complete one
    expect(predictions[0].time).toBe(addHours(NOW, -4));
  });

  it("falls back when the model didn't beat Open-Meteo", () => {
    expect(predictNext24(inputs, { ...meta, use_model: false }, score)).toBeNull();
  });

  it("never forecasts below zero", () => {
    expect(predictNext24(inputs, meta, () => -12)![0].pm25).toBe(0);
  });
});

describe("station readings", () => {
  it("averages stations per hour and drops impossible values", () => {
    expect(cityAverage([
      { time: "2026-11-20T09:00", pm25: 100 },
      { time: "2026-11-20T09:00", pm25: 200 },
      { time: "2026-11-20T09:00", pm25: -5 },
      { time: "2026-11-20T09:00", pm25: 5000 },
      { time: "2026-11-20T10:00", pm25: 0 },
    ])).toEqual({ "2026-11-20T09:00": 150 });
  });

  it("finds the latest fresh hour", () => {
    expect(freshIssueTime({ "2026-11-20T04:00": 90 }, NOW)).toBe("2026-11-20T04:00");
    expect(freshIssueTime({ "2026-11-20T01:00": 90 }, NOW)).toBeNull();
  });

  it("fills only short gaps, like the notebook", () => {
    const series = { "2026-01-01T00:00": 1, "2026-01-01T03:00": 4, "2026-01-01T08:00": 9 };
    const filled = fillShortGaps(series, "2026-01-01T00:00", "2026-01-01T09:00");
    expect(filled["2026-01-01T01:00"]).toBe(2);
    expect(filled["2026-01-01T02:00"]).toBe(3);
    expect(filled["2026-01-01T05:00"]).toBeUndefined(); // A 4-hour gap stays empty
  });
});

describe("features", () => {
  it("builds the calendar features as pandas does", () => {
    const f = buildFeatures(
      { city: "Mumbai", issueTime: "2026-11-08T22:00", horizon: 3, observed, openMeteo: { "2026-11-08T22:00": 50, "2026-11-09T01:00": 60 }, weather },
      { features: FEATURES, cities: ["Delhi", "Mumbai"], diwali: ["2026-11-08"] },
    );
    // observed has no values on 8 Nov, so the station features are missing: no vector
    expect(f).toBeNull();
    const obs = hourly("2026-11-07T20:00", 27, () => 80);
    const v = buildFeatures(
      { city: "Mumbai", issueTime: "2026-11-08T22:00", horizon: 3, observed: obs, openMeteo: { "2026-11-08T22:00": 50, "2026-11-09T01:00": 60 }, weather },
      { features: FEATURES, cities: ["Delhi", "Mumbai"], diwali: ["2026-11-08"] },
    )!;
    const at = (name: string) => v[FEATURES.indexOf(name)];
    expect(at("hour")).toBe(1); // Target is 01:00 on 9 Nov
    expect(at("weekday")).toBe(0); // 9 Nov 2026 is a Monday
    expect(at("month")).toBe(11);
    expect(at("festival")).toBe(1); // A day after Diwali
    expect(at("bias_now")).toBe(30);
    expect(at("city_Mumbai")).toBe(1);
    expect(at("city_Delhi")).toBe(0);
    expect(at("wind_sin")).toBeCloseTo(1);
  });
});

describe("applying the forecast", () => {
  it("replaces PM2.5 only for forecast hours and keeps other pollutants", () => {
    const hours = [
      { time: "2026-11-20T10:00", concentrations: { pm25: 150, no2: 40 } },
      { time: "2026-11-20T11:00", concentrations: { pm25: 150, no2: 40 } },
    ];
    expect(applyPredictions(hours, [{ time: "2026-11-20T11:00", pm25: 210 }])).toEqual([
      hours[0],
      { time: "2026-11-20T11:00", concentrations: { pm25: 210, no2: 40 } },
    ]);
  });
});
