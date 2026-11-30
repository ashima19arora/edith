"""The model's features, in one place. EDITH's app rebuilds exactly these in lib/forecast-features.ts,
and a parity test (lib/forecast-model.test.ts) checks the two agree on real rows.

A forecast is issued at hour t (the latest hour with a station reading) for a target hour t+h,
h = 1..24. Everything here is known at time t: past station readings, and Open-Meteo's forecasts
of PM2.5 and weather for the target hour.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

HORIZONS = list(range(1, 25))
LAGS = [1, 3, 6, 24]

# Main Diwali (Lakshmi Puja) night each year; checked against Drik Panchang listings, 30 Nov 2026.
# 2024 was split, with much of North India celebrating on 31 Oct; the ±3-day window covers both.
DIWALI = ["2022-10-24", "2023-11-12", "2024-11-01", "2025-10-20", "2026-11-08"]
FESTIVAL_DAYS = 3  # Days either side of Diwali when firecrackers lift PM2.5

WEATHER = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m", "precipitation", "boundary_layer_height"]


MAX_GAP_HOURS = 3


def fill_short_gaps(series: pd.Series, max_gap: int = MAX_GAP_HOURS) -> pd.Series:
    """Straight-line fill of gaps of up to `max_gap` missing hours between two readings. Longer gaps stay
    missing entirely (pandas' `limit=` would part-fill them, which the app's TypeScript does not do)."""
    missing = series.isna()
    run_id = (missing != missing.shift()).cumsum()
    run_length = missing.groupby(run_id).transform("size")
    inside = series.ffill().notna() & series.bfill().notna()
    fillable = missing & (run_length <= max_gap) & inside
    return series.where(~fillable, series.interpolate(limit_area="inside"))


def feature_names(cities: list[str]) -> list[str]:
    """Column order the model is trained on, and the order the app must build."""
    return (
        ["horizon", "om_target", "om_now", "obs_now"]
        + [f"obs_lag{k}" for k in LAGS]
        + ["obs_mean6", "obs_mean24", "bias_now"]
        + WEATHER
        + ["wind_sin", "wind_cos", "hour", "hour_sin", "hour_cos", "weekday", "month", "month_sin", "month_cos", "festival"]
        + [f"city_{c}" for c in cities]
    )


def festival_flag(times: pd.Series) -> np.ndarray:
    days = times.dt.normalize()
    flag = np.zeros(len(times), dtype=int)
    for d in pd.to_datetime(DIWALI):
        flag |= ((days - d).abs() <= pd.Timedelta(days=FESTIVAL_DAYS)).to_numpy().astype(int)
    return flag


def build_frame(hourly: pd.DataFrame, cities: list[str], horizons=HORIZONS, issue_every: int = 1) -> pd.DataFrame:
    """One row per (city, issue hour t, horizon h) from a complete hourly grid per city.

    `hourly` has columns city, time (IST, every hour, no gaps), obs (station PM2.5, may be NaN),
    om_pm25, and the WEATHER columns plus wind_direction_10m. Rows whose inputs or target are
    missing are dropped, so the model only learns from complete cases.
    """
    out = []
    for city, g in hourly.groupby("city", sort=False):
        g = g.sort_values("time").reset_index(drop=True)
        obs = g["obs"]
        base = pd.DataFrame(
            {
                "city": city,
                "issue_time": g["time"],
                "om_now": g["om_pm25"],
                "obs_now": obs,
                **{f"obs_lag{k}": obs.shift(k) for k in LAGS},
                # Means over the last 6 and 24 hours, needing at least half the hours present
                "obs_mean6": obs.rolling(6, min_periods=3).mean(),
                "obs_mean24": obs.rolling(24, min_periods=12).mean(),
            }
        )
        base["bias_now"] = base["obs_now"] - base["om_now"]
        base = base.iloc[::issue_every]
        for h in horizons:
            target = g.shift(-h)
            rows = base.copy()
            rows["horizon"] = h
            rows["target_time"] = target["time"].reindex(rows.index)
            rows["om_target"] = target["om_pm25"].reindex(rows.index)
            rows["y"] = target["obs"].reindex(rows.index)
            for w in WEATHER + ["wind_direction_10m"]:
                rows[w] = target[w].reindex(rows.index)
            out.append(rows)
    frame = pd.concat(out, ignore_index=True)
    frame = add_calendar(frame, cities)
    needed = feature_names(cities) + ["y"]
    return frame.dropna(subset=needed).reset_index(drop=True)


def add_calendar(frame: pd.DataFrame, cities: list[str]) -> pd.DataFrame:
    t = frame["target_time"]
    radians = np.deg2rad(frame["wind_direction_10m"])
    frame["wind_sin"], frame["wind_cos"] = np.sin(radians), np.cos(radians)
    frame["hour"] = t.dt.hour
    frame["hour_sin"], frame["hour_cos"] = np.sin(2 * np.pi * frame["hour"] / 24), np.cos(2 * np.pi * frame["hour"] / 24)
    frame["weekday"] = t.dt.weekday  # Monday 0
    frame["month"] = t.dt.month
    frame["month_sin"], frame["month_cos"] = np.sin(2 * np.pi * frame["month"] / 12), np.cos(2 * np.pi * frame["month"] / 12)
    frame["festival"] = festival_flag(t)
    for c in cities:
        frame[f"city_{c}"] = (frame["city"] == c).astype(int)
    return frame
