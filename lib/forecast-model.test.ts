import { describe, expect, it } from "vitest";
import fixture from "./forecast-fixture.json";
import meta from "./forecast-meta.json";
import { buildFeatures, type TargetWeather } from "./forecast-features";
import { score } from "./forecast-model.js";

// Rows from the notebook's test set: the raw hourly inputs the app would have, the features Python built
// from them, and Python's prediction. The app must reproduce both exactly.
const spec = { features: meta.features, cities: meta.cities.map((c) => c.name), diwali: meta.diwali };

describe("EDITH model matches the notebook", () => {
  it.each(fixture.map((row, i) => [i, row] as const))("row %i: same features and prediction", (_, row) => {
    const features = buildFeatures(
      {
        city: row.city,
        issueTime: row.issueTime,
        horizon: row.horizon,
        observed: row.observed,
        openMeteo: row.openMeteo,
        weather: row.weather as TargetWeather,
      },
      spec,
    );
    expect(features).not.toBeNull();
    features!.forEach((value, i) => expect(value, meta.features[i]).toBeCloseTo(row.features[i], 3));
    expect(score(features!)).toBeCloseTo(row.prediction, 2);
  });
});
