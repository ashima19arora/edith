// Types for lib/forecast-model.js, which ml/EDITH_forecast.ipynb generates with m2cgen.
// Input: features in the order of lib/forecast-meta.json "features". Output: PM2.5 in µg/m³.
export function score(input: number[]): number;
