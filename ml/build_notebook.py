"""Writes EDITH_forecast.ipynb from the cells below, so the notebook's structure lives in reviewable code.

    ml/.venv/Scripts/python ml/build_notebook.py
    ml/.venv/Scripts/jupyter nbconvert --to notebook --execute --inplace ml/EDITH_forecast.ipynb
"""

from pathlib import Path

import nbformat as nbf

cells: list = []


def md(text: str) -> None:
    cells.append(nbf.v4.new_markdown_cell(text.strip()))


def code(text: str) -> None:
    cells.append(nbf.v4.new_code_cell(text.strip()))


# =================================================================================================
md("""
# EDITH: AI-powered air quality forecasting and household footprint tracker
## Part 5: Correcting the PM2.5 forecast for Indian cities

**EDITH** (Environmental Defence & Impact Tracking Hero) tells people in Indian cities when the air is safe to go
out. Today its forecast comes straight from Open-Meteo, which runs a global model on a coarse grid. This notebook
trains a model that **corrects that forecast using real ground-station readings, recent pollution and weather**,
and checks honestly whether it is more accurate.

The notebook follows **CRISP-DM**: Business understanding → Data understanding → Data preparation → Modelling →
Evaluation → Deployment. Every chart is also saved to `ml/figures/` for the report.

> Run order: `python ml/fetch_data.py` once (downloads and caches the data), then run this notebook top to bottom.
""")

# =================================================================================================
md("""
## 1. Business understanding

**The problem.** EDITH's advice ("go out 4–6 PM", "start the purifier before 9 PM") is only as good as the hourly
PM2.5 forecast behind it. Open-Meteo's forecast comes from CAMS, a global model with ~40 km grid cells. It does not
know local Indian patterns: a city's own traffic and cooking peaks, winter inversions, stubble burning upwind, or
Diwali night.

**What we want.** For each hour in the next 24, predict the PM2.5 that ground stations will actually measure.

**What counts as success.** Lower error than raw Open-Meteo on data the model has never seen (the most recent six
months), measured by MAE in µg/m³, and more forecasts landing in the right **AQI category**, which is what EDITH
users actually see. If the model does not beat Open-Meteo, EDITH keeps using Open-Meteo.

**Users.** People deciding when to walk, commute, exercise, or keep elders and children indoors.
""")

code("""
import json
import warnings
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

from features import DIWALI, HORIZONS, WEATHER, build_frame, feature_names, fill_short_gaps

warnings.filterwarnings("ignore", category=FutureWarning)
pd.set_option("display.width", 140)
pd.set_option("display.max_columns", 30)
sns.set_theme(style="whitegrid", context="notebook")

ROOT = Path.cwd()
DATA = ROOT / "data"
FIGURES = ROOT / "figures"
FIGURES.mkdir(exist_ok=True)
APP_LIB = ROOT.parent / "lib"
SEED = 42


def save(fig, name):
    \"\"\"Saves a figure for the report and shows it here.\"\"\"
    fig.savefig(FIGURES / f"{name}.png", dpi=150, bbox_inches="tight")
    plt.show()
""")

# =================================================================================================
md("""
## 2. Data understanding

Three sources, all hourly, up to yesterday:

| Source | What it is | Role |
|---|---|---|
| **OpenAQ** (CPCB stations) | PM2.5 measured at government monitoring stations | **Ground truth**, the thing we predict |
| **Open-Meteo air quality** | CAMS model PM2.5 at the city centre | The **baseline** we want to beat, and a key input |
| **Open-Meteo weather** | Temperature, humidity, wind, rain, boundary-layer height from Open-Meteo's archive (for this period, ECMWF IFS stitched from the first hours of each forecast run) | Inputs that drive how pollution builds up or clears |

All times are **Indian Standard Time (IST)**. OpenAQ reports in UTC, so `fetch_data.py` already converted it.

### A gap in the ground truth, and the study window it forces

The plan was to start in August 2022, when Open-Meteo's history begins. But checking OpenAQ station by station
showed that **it holds no Indian CPCB data between 1 November 2022 and 18 February 2025**, for any station:

* the older station feeds on OpenAQ ("CPCB" from 2016, "caaqm" from 2018) all stop around **October 2022**;
* OpenAQ re-registered CPCB's network with **new sensor ids**, which start on **18 February 2025**.

For example, R K Puram's old sensor ends in February 2018 and its new one begins on 18 February 2025, with nothing
from either in between. A model can only learn where there is ground truth, so **the study window is
18 February 2025 to yesterday**, about 21 months. It still contains a full winter (Nov 2025–Feb 2026), two
stubble-burning and Diwali seasons (Oct–Nov 2025 and Oct–Nov 2026) and a monsoon.
""")

code("""
from fetch_data import OPENAQ_START

stations = pd.read_csv(DATA / "openaq_stations.csv")
readings = pd.read_parquet(DATA / "openaq_pm25.parquet")
WINDOW_START = pd.Timestamp(OPENAQ_START)
om = pd.read_parquet(DATA / "open_meteo_aq.parquet").query("time >= @WINDOW_START")
weather = pd.read_parquet(DATA / "weather.parquet").query("time >= @WINDOW_START")
readings = readings[readings.time >= WINDOW_START]

print(f"Station readings: {len(readings):,} rows from {readings.station_id.nunique()} stations")
print(f"Open-Meteo PM2.5: {len(om):,} rows | Weather: {len(weather):,} rows")
print(f"Period: {om.time.min():%d %b %Y} to {om.time.max():%d %b %Y}")
stations[["city", "name", "provider", "readings"]]
""")

md("""
### Coverage: how often do we actually have a station reading?

A city's PM2.5 for an hour is the **average of its stations** that reported that hour. Below is the share of hours
with at least one reading, by city and month. White means no data.
""")

code("""
city_hourly = readings.groupby(["city", "time"], as_index=False)["pm25"].mean()
all_hours = pd.date_range(om.time.min(), om.time.max(), freq="h")
coverage = (
    city_hourly.assign(month=city_hourly.time.dt.to_period("M"))
    .groupby(["city", "month"]).size()
    .div(pd.Series(all_hours).dt.to_period("M").value_counts(), level="month")
    .unstack("month").fillna(0)
)
fig, ax = plt.subplots(figsize=(16, 4))
sns.heatmap(coverage, cmap="YlGn", vmin=0, vmax=1, cbar_kws={"label": "share of hours with a reading"}, ax=ax)
ax.set_title("Missing-data map: station coverage by city and month")
ax.set_xlabel("")
ax.set_ylabel("")
ax.set_xticklabels([t.get_text()[:7] for t in ax.get_xticklabels()], rotation=90, fontsize=7)
save(fig, "01_missing_data_map")

overall = city_hourly.groupby("city").size().div(len(all_hours)).rename("coverage").sort_values()
overall.to_frame().style.format("{:.0%}")
""")

md("""
**Which cities stay in.** A city needs station readings for at least **60% of all hours**, and at least **50% of the
last six months** (the test period), otherwise we could neither learn its patterns nor test them fairly.
""")

code("""
TEST_START = pd.Timestamp(om.time.max().normalize() - pd.DateOffset(months=6) + pd.Timedelta(days=1))
recent_hours = all_hours[all_hours >= TEST_START]
recent = city_hourly[city_hourly.time >= TEST_START].groupby("city").size().div(len(recent_hours))
check = pd.DataFrame({"overall": overall, "last_6_months": recent}).fillna(0)
check["kept"] = (check.overall >= 0.60) & (check.last_6_months >= 0.50)
CITIES = sorted(check.index[check.kept])
DROPPED = sorted(check.index[~check.kept])
print("Kept:", CITIES)
print("Dropped:", DROPPED or "none")
check.style.format({"overall": "{:.0%}", "last_6_months": "{:.0%}"})
""")

md("### Summary statistics (raw, before cleaning)")

code("""
summary = readings.groupby("city")["pm25"].describe(percentiles=[0.05, 0.5, 0.95]).round(1)
summary
""")

md("""
Things to notice: minimums at or below zero and maximums far above anything physically plausible for a city average
are **sensor faults**, not air. We remove them in the next section.
""")

# =================================================================================================
md("""
## 3. Data preparation

Cleaning rules, applied to each station before averaging:

1. **Impossible values.** PM2.5 at or below 0, or above 1,000 µg/m³ (above the instruments' range), are removed.
2. **Spikes.** A reading more than **4×** the station's own 24-hour rolling median *and* above 300 µg/m³ is a
   one-off spike (dust on the sensor, a fault), not city air. Removed.
3. **Stuck sensors.** The exact same value for **6+ hours in a row** usually means the sensor froze. Removed.
""")

code("""
r = readings[readings.city.isin(CITIES)].sort_values(["station_id", "time"]).copy()
steps = {"raw station readings": len(r)}

r = r[(r.pm25 > 0) & (r.pm25 <= 1000)]
steps["after removing impossible values"] = len(r)

median24 = r.groupby("station_id")["pm25"].transform(lambda s: s.rolling(24, min_periods=6, center=True).median())
r = r[~((r.pm25 > 4 * median24) & (r.pm25 > 300))]
steps["after removing spikes"] = len(r)

run_id = r.groupby("station_id")["pm25"].transform(lambda s: (s != s.shift()).cumsum())
run_length = r.groupby(["station_id", run_id])["pm25"].transform("size")
r = r[run_length < 6]
steps["after removing stuck sensors"] = len(r)

pd.Series(steps, name="rows").to_frame().assign(removed=lambda d: d.rows.iloc[0] - d.rows)
""")

md("""
**From stations to one value per city per hour.** We average the cleaned stations, then lay every city on a
complete hourly grid so missing hours are visible. **Short gaps (up to 3 hours)** are filled by straight-line
interpolation; **longer gaps stay missing** and those hours are dropped later, because guessing a whole day of air
would teach the model made-up patterns.
""")

code("""
city_obs = r.groupby(["city", "time"], as_index=False)["pm25"].mean().rename(columns={"pm25": "obs"})
grid = pd.MultiIndex.from_product([CITIES, all_hours], names=["city", "time"]).to_frame(index=False)
hourly = grid.merge(city_obs, on=["city", "time"], how="left")
missing_before = hourly.obs.isna().sum()
hourly["obs"] = hourly.groupby("city")["obs"].transform(fill_short_gaps)
print(f"Hours on the grid: {len(hourly):,}")
print(f"Missing before gap filling: {missing_before:,} | after filling short gaps: {hourly.obs.isna().sum():,}")
""")

md("""
**Merging the sources** on city + hour. One weather variable needs care: **boundary-layer height** (how high the
air mixes) has gaps in the archive. Let's see where.
""")

code("""
hourly = hourly.merge(om, on=["city", "time"], how="left").merge(weather, on=["city", "time"], how="left")
blh_missing = hourly.boundary_layer_height.isna().groupby(hourly.time.dt.to_period("M")).mean()
print("Months with missing boundary-layer height:")
print(blh_missing[blh_missing > 0].map("{:.0%}".format).to_string())
""")

md("""
Where it is missing, we fill it with the **median for that city, month and hour of day**: boundary-layer height
follows a strong daily and seasonal cycle, so this is a sensible stand-in, and the app always has a real forecast
value at run time.
""")

code("""
key = [hourly.city, hourly.time.dt.month, hourly.time.dt.hour]
hourly["boundary_layer_height"] = hourly["boundary_layer_height"].fillna(
    hourly.groupby(key)["boundary_layer_height"].transform("median")
)
print("Still missing after filling:", hourly[WEATHER + ["om_pm25"]].isna().sum().sum())
hourly.describe().T[["mean", "std", "min", "max"]].round(1)
""")

# =================================================================================================
md("""
## 4. Exploratory data analysis

Before modelling, what does Indian city air actually look like, and where does Open-Meteo go wrong?
""")

md("### PM2.5 by month: the winter peak")

code("""
monthly = hourly.dropna(subset=["obs"]).assign(month=lambda d: d.time.dt.month).groupby(["city", "month"]).obs.mean().unstack(0)
fig, ax = plt.subplots(figsize=(11, 5))
monthly.plot(ax=ax, marker="o")
ax.axhline(60, color="grey", ls="--", lw=1)
ax.text(12.1, 60, "60: CPCB 'Satisfactory' limit", va="center", fontsize=8, color="grey")
ax.set_xticks(range(1, 13), ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])
ax.set_ylabel("mean PM2.5 (µg/m³)")
ax.set_xlabel("")
ax.set_title("PM2.5 by month: every city peaks in winter, the north far more")
ax.legend(ncol=4, fontsize=8)
save(fig, "02_pm25_by_month")
""")

md("""
Northern, inland cities (Delhi, Lucknow) rise several-fold from November to January: cold, still air traps pollution
near the ground and stubble smoke drifts in. Coastal cities (Mumbai, Chennai) are cleaner, because sea breezes keep
flushing the air.
""")

md("### Hour of day")

code("""
hourly_profile = hourly.dropna(subset=["obs"]).assign(hour=lambda d: d.time.dt.hour).groupby(["city", "hour"]).obs.mean().unstack(0)
fig, ax = plt.subplots(figsize=(11, 5))
hourly_profile.plot(ax=ax)
ax.set_xticks(range(0, 24, 2))
ax.set_xlabel("hour of day (IST)")
ax.set_ylabel("mean PM2.5 (µg/m³)")
ax.set_title("Hour of day: worst late at night and early morning, cleanest mid-afternoon")
ax.legend(ncol=4, fontsize=8)
save(fig, "03_hour_of_day")
""")

md("""
The afternoon dip is the sun heating the ground: the air mixes higher and dilutes pollution. After sunset it
settles into a shallow layer and PM2.5 climbs. This is exactly why EDITH's "Go Time" is usually mid-afternoon.
""")

md("### Diwali and stubble burning")

code("""
delhi = hourly[hourly.city == ("Delhi" if "Delhi" in CITIES else CITIES[0])]
daily = delhi.set_index("time").obs.resample("D").mean()
years = sorted({pd.Timestamp(d).year for d in DIWALI if pd.Timestamp(d) >= WINDOW_START and pd.Timestamp(d) <= daily.index.max()})
fig, axes = plt.subplots(len(years), 1, figsize=(11, 2.2 * len(years)), sharey=True)
for ax, year in zip(np.atleast_1d(axes), years):
    window = daily[f"{year}-10-01":f"{year}-11-30"]
    ax.fill_between(window.index, window.values, color="#d81e3c", alpha=0.35)
    ax.plot(window.index, window.values, color="#d81e3c", lw=1)
    diwali = pd.Timestamp(next(d for d in DIWALI if d.startswith(str(year))))
    ax.axvline(diwali, color="black", ls="--", lw=1)
    ax.text(diwali, ax.get_ylim()[1] * 0.85 if ax.get_ylim()[1] else 1, " Diwali", fontsize=8)
    ax.set_ylabel(str(year))
fig.suptitle(f"{delhi.city.iloc[0]}: daily PM2.5, October–November (stubble season + Diwali)", y=1.0)
fig.tight_layout()
save(fig, "04_diwali_stubble")
""")

md("""
Every year PM2.5 climbs through October as crop stubble is burnt in Punjab and Haryana, then jumps around Diwali
night from firecrackers. That is why the model gets a **festival flag** (±3 days around Diwali).
""")

md("### Weather: wind and boundary-layer height")

code("""
d = hourly.dropna(subset=["obs"]).copy()
d["wind bin"] = pd.cut(d.wind_speed_10m, [0, 3, 6, 9, 12, 16, 22, 100], include_lowest=True)
d["mixing-height bin"] = pd.cut(d.boundary_layer_height, [0, 100, 200, 400, 700, 1000, 1500, 5000], include_lowest=True)
fig, axes = plt.subplots(1, 2, figsize=(13, 4.5))
for ax, col, label in [(axes[0], "wind bin", "wind speed (km/h)"), (axes[1], "mixing-height bin", "boundary-layer height (m)")]:
    d.groupby([col, "city"], observed=True).obs.median().unstack().plot(ax=ax, marker="o", legend=ax is axes[1])
    ax.set_xlabel(label)
    ax.set_ylabel("median PM2.5 (µg/m³)")
    ax.tick_params(axis="x", rotation=30)
axes[1].legend(ncol=2, fontsize=7)
fig.suptitle("Still, shallow air traps pollution: PM2.5 falls as wind and mixing height rise")
fig.tight_layout()
save(fig, "05_wind_and_mixing_height")
""")

md("### Correlation between the inputs and PM2.5")

code("""
corr_cols = ["obs", "om_pm25"] + WEATHER
corr = hourly[corr_cols].dropna().corr()
fig, ax = plt.subplots(figsize=(7, 6))
sns.heatmap(corr, annot=True, fmt=".2f", cmap="RdBu_r", vmin=-1, vmax=1, ax=ax)
ax.set_title("Correlation heatmap (all cities, hourly)")
save(fig, "06_correlation_heatmap")
""")

md("""
### The problem we are fixing: Open-Meteo vs what stations measured

If Open-Meteo were right, the points below would sit on the diagonal.
""")

code("""
pair = hourly.dropna(subset=["obs", "om_pm25"])
fig, axes = plt.subplots(2, (len(CITIES) + 1) // 2, figsize=(16, 7), sharex=True, sharey=True)
for ax, city in zip(axes.ravel(), CITIES):
    c = pair[pair.city == city].sample(min(4000, (pair.city == city).sum()), random_state=SEED)
    ax.scatter(c.om_pm25, c.obs, s=3, alpha=0.25)
    ax.plot([0, 500], [0, 500], color="black", lw=1)
    ax.set_xlim(0, 400)
    ax.set_ylim(0, 400)
    ax.set_title(city, fontsize=10)
for ax in axes.ravel()[len(CITIES):]:
    ax.axis("off")
fig.supxlabel("Open-Meteo PM2.5 (µg/m³)")
fig.supylabel("Station PM2.5 (µg/m³)")
fig.suptitle("Open-Meteo vs ground stations: wide scatter and city-specific bias")
fig.tight_layout()
save(fig, "07_open_meteo_vs_actual")
""")

code("""
season = {12: "Winter", 1: "Winter", 2: "Winter", 3: "Spring", 4: "Spring", 5: "Summer", 6: "Summer",
          7: "Monsoon", 8: "Monsoon", 9: "Monsoon", 10: "Post-monsoon", 11: "Post-monsoon"}
bias = pair.assign(season=pair.time.dt.month.map(season), bias=pair.om_pm25 - pair.obs)
table = bias.groupby(["city", "season"]).bias.mean().unstack()[["Winter", "Spring", "Summer", "Monsoon", "Post-monsoon"]]
fig, ax = plt.subplots(figsize=(9, 5))
sns.heatmap(table, annot=True, fmt=".0f", cmap="RdBu_r", center=0, ax=ax, cbar_kws={"label": "Open-Meteo minus station (µg/m³)"})
ax.set_title("Open-Meteo bias by city and season (blue = it under-predicts)")
ax.set_xlabel("")
ax.set_ylabel("")
save(fig, "08_open_meteo_bias")
""")

md("""
Open-Meteo's error is **systematic**: it depends on the city and season in a repeatable way. A systematic error is
exactly what a model trained on local station data can learn to correct.
""")

# =================================================================================================
md("""
## 5. Modelling

### Features
A forecast is made at hour **t** (the latest hour with a station reading) for a target hour **t + h**, with
h = 1 to 24. Every feature is something EDITH knows at time t (built in `ml/features.py`; the app rebuilds the same
features in TypeScript):

| Group | Features |
|---|---|
| Open-Meteo | PM2.5 forecast for the target hour, and for now |
| Recent air | PM2.5 now; 1, 3, 6 and 24 hours ago; 6- and 24-hour averages; how far Open-Meteo is off right now |
| Weather at the target hour | temperature, humidity, wind speed and direction, rain, boundary-layer height |
| Calendar | hour, weekday, month (also as sine/cosine so 23:00 sits next to 00:00), Diwali flag |
| Where and when | city (one column each), forecast horizon h |

The **target** is the station PM2.5 at t + h. One model covers all 24 horizons, with h as a feature.

To keep memory reasonable, a forecast is issued **every 3 hours** (00:00, 03:00, ...), each with all 24 horizons.
""")

code("""
FEATURES = feature_names(CITIES)
frame = build_frame(hourly, CITIES, issue_every=3)
frame[FEATURES] = frame[FEATURES].astype("float32")
print(f"{len(frame):,} rows × {len(FEATURES)} features")
frame[["city", "issue_time", "horizon", "obs_now", "om_target", "y"]].head()
""")

md("""
### Splitting by time, never at random

Random splits would let the model peek at the future: an hour in the test set would have its neighbours in
training. Instead:

* **Train**: from 18 February 2025 until the validation period (includes Diwali and stubble season 2025).
* **Validation**: the five months before the test set, including the January–February winter, used to choose
  settings and stop training early.
* **Test**: the **most recent six months**, including October–November's stubble season and Diwali. Touched once,
  at the very end.

A forecast belongs to the period of its **issue time**; forecasts whose target hour crosses into the next period are
dropped, so no test hour ever leaks into training.
""")

code("""
VAL_START = TEST_START - pd.DateOffset(months=5)


def assign_periods(f):
    \"\"\"Labels each forecast train / val / test by its issue time, dropping ones whose target crosses a boundary.\"\"\"
    period = np.select([f.issue_time >= TEST_START, f.issue_time >= VAL_START], ["test", "val"], "train")
    boundary = pd.to_datetime(np.select([period == "test", period == "val"], [pd.Timestamp.max, TEST_START], VAL_START))
    keep = f.target_time < boundary
    return f[keep].assign(period=period[keep])


frame = assign_periods(frame)
train, val, test = (frame[frame.period == p] for p in ["train", "val", "test"])
split_table = frame.groupby("period").agg(rows=("y", "size"), start=("issue_time", "min"), end=("issue_time", "max")).loc[["train", "val", "test"]]
split_table
""")

md("""
### The models

* **Persistence**: "the next 24 hours will be like now". A tough baseline for the first few hours.
* **Raw Open-Meteo**: what EDITH shows today.
* **Ridge regression**: a straight-line model, standardised inputs, strength chosen on validation.
* **Random Forest**: many decision trees averaged. Trained on a 300,000-row sample to keep it quick.
* **LightGBM**: gradient-boosted trees. Light tuning on validation only, and kept small enough to ship inside
  the app (at most 250 trees of 31 leaves, about 1 MB of JavaScript).
""")

code("""
from lightgbm import LGBMRegressor, early_stopping
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X_train, y_train = train[FEATURES], train.y
X_val, y_val = val[FEATURES], val.y
predictions_val = {"Persistence": val.obs_now, "Open-Meteo": val.om_target}

# Ridge: choose the strength on validation
ridge_scores = {}
for alpha in [0.1, 1, 10, 100]:
    model = make_pipeline(StandardScaler(), Ridge(alpha=alpha)).fit(X_train, y_train)
    ridge_scores[alpha] = mean_absolute_error(y_val, model.predict(X_val))
best_alpha = min(ridge_scores, key=ridge_scores.get)
print("Ridge validation MAE by alpha:", {k: round(v, 2) for k, v in ridge_scores.items()}, "→ alpha", best_alpha)
""")

code("""
# Random Forest on a sample of the training rows
sample = train.sample(min(300_000, len(train)), random_state=SEED)
rf = RandomForestRegressor(n_estimators=100, max_depth=18, min_samples_leaf=20, max_features=0.5, n_jobs=-1, random_state=SEED)
rf.fit(sample[FEATURES], sample.y)
predictions_val["Random Forest"] = rf.predict(X_val)
print(f"Random Forest validation MAE: {mean_absolute_error(y_val, predictions_val['Random Forest']):.2f}")
""")

code("""
# LightGBM: a small grid, early stopping on validation, sizes that fit in the app
grid_results = []
for num_leaves in [15, 31]:
    for min_child_samples in [50, 200]:
        model = LGBMRegressor(
            n_estimators=250, learning_rate=0.08, num_leaves=num_leaves, min_child_samples=min_child_samples,
            subsample=0.8, subsample_freq=1, colsample_bytree=0.8, objective="regression_l1",
            random_state=SEED, verbose=-1,
        )
        model.fit(X_train, y_train, eval_set=[(X_val, y_val)], eval_metric="l1", callbacks=[early_stopping(30, verbose=False)])
        grid_results.append({"num_leaves": num_leaves, "min_child_samples": min_child_samples,
                             "trees": model.best_iteration_, "val_MAE": mean_absolute_error(y_val, model.predict(X_val))})
grid_results = pd.DataFrame(grid_results).sort_values("val_MAE")
best = grid_results.iloc[0]
grid_results.round(2)
""")

md("""
The **L1 (absolute-error) objective** is used because MAE is our headline metric and PM2.5 has heavy-tailed spikes
that a squared-error model chases too hard. Now the chosen settings are retrained on **train + validation** (more,
and more recent, data) with the tree count found by early stopping. Only then is the test set used.
""")

code("""
lgbm = LGBMRegressor(
    n_estimators=int(best.trees), learning_rate=0.08, num_leaves=int(best.num_leaves),
    min_child_samples=int(best.min_child_samples), subsample=0.8, subsample_freq=1, colsample_bytree=0.8,
    objective="regression_l1", random_state=SEED, verbose=-1,
)
train_val = pd.concat([train, val])
lgbm.fit(train_val[FEATURES], train_val.y)
ridge = make_pipeline(StandardScaler(), Ridge(alpha=best_alpha)).fit(train_val[FEATURES], train_val.y)
rf_sample = train_val.sample(min(300_000, len(train_val)), random_state=SEED)
rf.fit(rf_sample[FEATURES], rf_sample.y)
print(f"LightGBM: {int(best.trees)} trees, {int(best.num_leaves)} leaves, min {int(best.min_child_samples)} rows per leaf")
""")

# =================================================================================================
md("""
## 6. Evaluation (test set: the most recent six months)

Metrics:
* **MAE**: the average size of the error, in µg/m³. Our headline.
* **RMSE**: like MAE but punishes big misses more.
* **R²**: share of the variation explained (1 is perfect).
* **AQI-category accuracy**: how often the forecast lands in the same CPCB category as reality, using CPCB's PM2.5
  breakpoints (Good ≤30, Satisfactory ≤60, Moderate ≤90, Poor ≤120, Very Poor ≤250, Severe above). This is what a
  user actually sees.
""")

code("""
from sklearn.metrics import mean_squared_error, r2_score

BREAKS = [-np.inf, 30, 60, 90, 120, 250, np.inf]


def category(values):
    return np.digitize(np.asarray(values, dtype=float), BREAKS[1:-1], right=True)


def scores(y, p):
    return {"MAE": mean_absolute_error(y, p), "RMSE": mean_squared_error(y, p) ** 0.5, "R²": r2_score(y, p),
            "AQI category accuracy": (category(y) == category(p)).mean()}


test = test.copy()
test["Persistence"] = test.obs_now
test["Open-Meteo"] = test.om_target
test["Ridge"] = ridge.predict(test[FEATURES])
test["Random Forest"] = rf.predict(test[FEATURES])
test["LightGBM"] = lgbm.predict(test[FEATURES])
MODELS = ["Persistence", "Open-Meteo", "Ridge", "Random Forest", "LightGBM"]

overall = pd.DataFrame({m: scores(test.y, test[m]) for m in MODELS}).T
reduction = 1 - overall.loc["LightGBM", "MAE"] / overall.loc["Open-Meteo", "MAE"]
best_model = overall.MAE.idxmin()
print(f"Best model on test: {best_model}")
print(f"HEADLINE: LightGBM MAE is {reduction:.0%} lower than raw Open-Meteo on the held-out test set")
overall.style.format({"MAE": "{:.1f}", "RMSE": "{:.1f}", "R²": "{:.2f}", "AQI category accuracy": "{:.0%}"})
""")

md("### By city")

code("""
by_city = test.groupby("city").apply(lambda g: pd.Series({m: mean_absolute_error(g.y, g[m]) for m in MODELS}), include_groups=False)
by_city["Reduction vs Open-Meteo"] = 1 - by_city["LightGBM"] / by_city["Open-Meteo"]
fig, ax = plt.subplots(figsize=(11, 4.5))
by_city[["Open-Meteo", "Persistence", "LightGBM"]].plot.bar(ax=ax, color=["#9aa0a6", "#f4a259", "#d81e3c"])
ax.set_ylabel("MAE (µg/m³)")
ax.set_xlabel("")
ax.set_title("Test error by city: lower is better")
ax.tick_params(axis="x", rotation=0)
save(fig, "09_error_by_city")
by_city.style.format("{:.1f}").format({"Reduction vs Open-Meteo": "{:.0%}"})
""")

md("### By forecast horizon")

code("""
by_horizon = test.groupby("horizon").apply(lambda g: pd.Series({m: mean_absolute_error(g.y, g[m]) for m in MODELS}), include_groups=False)
fig, ax = plt.subplots(figsize=(11, 4.5))
for m, colour in zip(MODELS, ["#f4a259", "#9aa0a6", "#6c8ebf", "#59a14f", "#d81e3c"]):
    ax.plot(by_horizon.index, by_horizon[m], label=m, color=colour, lw=2.5 if m == "LightGBM" else 1.5)
ax.set_xlabel("hours ahead")
ax.set_ylabel("MAE (µg/m³)")
ax.set_title("Test error by forecast horizon")
ax.legend()
save(fig, "10_error_by_horizon")
by_horizon.loc[[1, 6, 12, 24]].style.format("{:.1f}")
""")

code("""
horizon_categories = pd.DataFrame({
    m: test.groupby("horizon").apply(lambda g: (category(g.y) == category(g[m])).mean(), include_groups=False)
    for m in MODELS
}).loc[[1, 6, 12, 24]]
horizon_categories.style.format("{:.0%}")
""")

md("### What the model relies on")

code("""
importance = pd.Series(lgbm.booster_.feature_importance("gain"), index=FEATURES).sort_values()
importance = importance / importance.sum()
fig, ax = plt.subplots(figsize=(8, 8))
importance.tail(15).plot.barh(ax=ax, color="#d81e3c")
ax.set_xlabel("share of total gain")
ax.set_title("LightGBM feature importance (top 15)")
save(fig, "11_feature_importance")
""")

md("""
### Does the weather input flatter the results?

The weather features (for the target hour) come from Open-Meteo's archive. For this period that is **ECMWF IFS,
stitched from the first few hours of each forecast run**, so it is close to what actually happened. In the app, the
target hour's weather is a forecast made **up to ~30 hours earlier**, which is a little less accurate. The test above
could therefore be slightly optimistic. Three checks:

1. **Deployed model, day-ahead weather.** The same model, but every test row's weather replaced by the forecast made
   a **full day earlier** (Open-Meteo's Previous Runs API). That is *worse* weather than the app usually has, so it
   is a conservative estimate of live accuracy. (Boundary-layer height is not archived day-ahead, so it stays as is.)
2. **Retrained on day-ahead weather.** Same settings, trained and tested with day-ahead weather.
3. **No target-hour weather at all.** Retrained without temperature, humidity, wind, rain and boundary-layer height:
   the worst case, which also covers boundary-layer height.

Each is compared with raw Open-Meteo **on the same rows**, overall and on the 6–24 hour horizons the app serves.
""")

code("""
day_ahead = pd.read_parquet(DATA / "weather_day_ahead.parquet")
DAY_AHEAD = [c for c in day_ahead.columns if c not in ("city", "time")]
hourly_d1 = hourly.drop(columns=DAY_AHEAD).merge(day_ahead, on=["city", "time"], how="left")
frame_d1 = assign_periods(build_frame(hourly_d1, CITIES, issue_every=3))
frame_d1[FEATURES] = frame_d1[FEATURES].astype("float32")
train_val_d1, test_d1 = frame_d1[frame_d1.period != "test"], frame_d1[frame_d1.period == "test"]

retrained_d1 = LGBMRegressor(**lgbm.get_params()).fit(train_val_d1[FEATURES], train_val_d1.y)
NO_WEATHER = [f for f in FEATURES if f not in WEATHER + ["wind_sin", "wind_cos"]]
no_weather = LGBMRegressor(**lgbm.get_params()).fit(train_val[NO_WEATHER], train_val.y)


def gains(rows, predictions):
    live = (rows.horizon >= 6).to_numpy()
    mae = mean_absolute_error(rows.y, predictions)
    return {
        "MAE": mae,
        "Open-Meteo MAE": mean_absolute_error(rows.y, rows.om_target),
        "Better than Open-Meteo (1-24 h)": 1 - mae / mean_absolute_error(rows.y, rows.om_target),
        "Better than Open-Meteo (6-24 h, what the app shows)": 1 - mean_absolute_error(rows.y[live], predictions[live])
        / mean_absolute_error(rows.y[live], rows.om_target[live]),
    }


weather_checks = pd.DataFrame({
    "Deployed model, archive weather (main result)": gains(test, lgbm.predict(test[FEATURES])),
    "Deployed model, day-ahead weather": gains(test_d1, lgbm.predict(test_d1[FEATURES])),
    "Retrained on day-ahead weather": gains(test_d1, retrained_d1.predict(test_d1[FEATURES])),
    "No target-hour weather": gains(test, no_weather.predict(test[NO_WEATHER])),
}).T
# The app quotes the lower of the deployed model's two live estimates, so it never claims more than measured.
LIVE_GAIN = float(weather_checks.loc[["Deployed model, archive weather (main result)", "Deployed model, day-ahead weather"],
                                     "Better than Open-Meteo (6-24 h, what the app shows)"].min())
print(f"Figure the app shows (conservative): {LIVE_GAIN:.1%}")
weather_checks.style.format({"MAE": "{:.2f}", "Open-Meteo MAE": "{:.2f}",
                             "Better than Open-Meteo (1-24 h)": "{:.1%}", "Better than Open-Meteo (6-24 h, what the app shows)": "{:.1%}"})
""")

md("""
If the day-ahead rows stay close to the main result, the model is not leaning on near-perfect weather: most of its
skill comes from recent station readings and Open-Meteo's PM2.5 (see the feature importance above).
""")

md("### One week, seen as a user would")

code("""
example_city = by_city["Open-Meteo"].idxmax()
h6 = test[(test.city == example_city) & (test.horizon == 6)].set_index("target_time").sort_index()
week = h6[h6.index >= h6.index.max() - pd.Timedelta(days=7)]
fig, ax = plt.subplots(figsize=(12, 4.5))
ax.plot(week.index, week.y, color="black", lw=2, label="Station (actual)")
ax.plot(week.index, week["Open-Meteo"], color="#9aa0a6", label="Open-Meteo")
ax.plot(week.index, week["LightGBM"], color="#d81e3c", label="EDITH model")
ax.set_ylabel("PM2.5 (µg/m³)")
ax.set_title(f"{example_city}, last week of the test set: 6-hour-ahead forecasts")
ax.legend()
save(fig, "12_example_week")
""")

md("""
### Honest limitations

* **The baseline is slightly flattered.** Open-Meteo's history is stitched from its daily runs, so for past dates it
  is a short-range forecast, not a true 24-hours-ahead one. In live use its long-horizon forecasts are a little
  worse, so the real-world gain at long horizons should be at least what we measure here.
* **City averages, not your street.** The model predicts the average of a few CPCB stations; one street can differ.
* **Needs recent readings, and OpenAQ is late.** The model leans on the latest station value, but OpenAQ's CPCB
  feed arrives about 5–6 hours late. So in the app a forecast is issued from a reading ~6 hours old, and what
  people see is 6–24 hours ahead for the model. The app therefore quotes the improvement measured on those
  horizons (computed in Deployment, below), not the all-horizon figure. With no reading in the last 8 hours, EDITH
  falls back to Open-Meteo.
""")

# =================================================================================================
md("""
## 7. Deployment

EDITH runs in the browser and on Vercel, so the model is exported to plain **JavaScript** with `m2cgen`, with no
Python server needed. We check the JavaScript gives the same numbers as Python, then save everything the app needs.
""")

code("""
import subprocess
import tempfile

import m2cgen as m2c

js = m2c.export_to_javascript(lgbm, function_name="score")
# m2cgen indents every nested branch; over half the file is spaces. Dropping them changes nothing in
# how it runs (every statement ends in ; or a brace) and keeps the full model under ~1 MB.
js = "\\n".join(line.strip() for line in js.splitlines())
module = (
    "// EDITH PM2.5 forecast correction model. Generated by ml/EDITH_forecast.ipynb with m2cgen; do not edit.\\n"
    "// Input: features in the order of lib/forecast-meta.json \\"features\\". Output: PM2.5 (µg/m³).\\n"
    + js + "\\nexport { score };\\n"
)
(APP_LIB / "forecast-model.js").write_text(module, encoding="utf-8")
print(f"lib/forecast-model.js: {len(module) / 1024:.0f} KB")

check_rows = test.sample(200, random_state=SEED)
script = module + f"\\nconsole.log(JSON.stringify({json.dumps(check_rows[FEATURES].astype(float).values.tolist())}.map(score)));"
with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as f:
    f.write(script)
js_predictions = np.array(json.loads(subprocess.check_output(["node", f.name], text=True)))
max_diff = np.abs(js_predictions - lgbm.predict(check_rows[FEATURES])).max()
print(f"Largest JS vs Python difference on 200 test rows: {max_diff:.2e} µg/m³")
assert max_diff < 1e-6
""")

md("""
**What the app needs to rebuild the features**: the city list and centres, the stations whose readings feed the
model, the feature order, and the test results it can quote. Plus a small **parity fixture**: real rows with their raw
inputs, expected features and predictions, so a Vitest test proves the TypeScript feature builder matches Python.
""")

code("""
from fetch_data import CITIES as CITY_CENTRES

kept_stations = stations[stations.city.isin(CITIES)]
print(f"Improvement the app shows (6-24 hours ahead, conservative weather check): {LIVE_GAIN:.1%}")
meta = {
    "name": "EDITH PM2.5 forecast correction",
    "trained_until": str(train_val.issue_time.max()),
    "test_period": [str(test.issue_time.min()), str(test.issue_time.max())],
    "cities": [
        {"name": c, "lat": CITY_CENTRES[c][0], "lng": CITY_CENTRES[c][1],
         "sensors": kept_stations[kept_stations.city == c].sensor_id.astype(int).tolist()}
        for c in CITIES
    ],
    "features": FEATURES,
    "horizons": HORIZONS,
    "diwali": DIWALI,
    "metrics": {
        "test_mae": {m: round(float(overall.loc[m, "MAE"]), 2) for m in MODELS},
        "test_category_accuracy": {m: round(float(overall.loc[m, "AQI category accuracy"]), 3) for m in MODELS},
        "improvement_vs_open_meteo": round(float(reduction), 3),
        # OpenAQ's CPCB feed arrives ~5-6 h late, so in the app people mostly see 6-24 hours ahead for the model.
        # The lower of the archive-weather and day-ahead-weather estimates (see "Does the weather input flatter...").
        "improvement_live": round(LIVE_GAIN, 3),
        "by_city_improvement": {c: round(float(v), 3) for c, v in by_city["Reduction vs Open-Meteo"].items()},
    },
    "use_model": bool(reduction > 0),
}
(APP_LIB / "forecast-meta.json").write_text(json.dumps(meta, indent=2))
print("use_model:", meta["use_model"], "| improvement:", f"{reduction:.1%}")
""")

code("""
# Parity fixture: for a few test rows, the raw hourly inputs the app would have, and what Python made of them.
fixture = []
indexed = hourly.set_index(["city", "time"])
for _, row in test.sample(12, random_state=SEED + 1).iterrows():
    city, t, h = row.city, row.issue_time, int(row.horizon)
    window = indexed.loc[city].loc[t - pd.Timedelta(hours=24): t]
    target = indexed.loc[city].loc[row.target_time]
    fixture.append({
        "city": city,
        "issueTime": t.strftime("%Y-%m-%dT%H:00"),
        "horizon": h,
        "observed": {ts.strftime("%Y-%m-%dT%H:00"): (None if pd.isna(v) else float(v)) for ts, v in window.obs.items()},
        "openMeteo": {t.strftime("%Y-%m-%dT%H:00"): float(indexed.loc[city].loc[t].om_pm25),
                      row.target_time.strftime("%Y-%m-%dT%H:00"): float(target.om_pm25)},
        "weather": {w: float(target[w]) for w in WEATHER + ["wind_direction_10m"]},
        "features": [float(row[f]) for f in FEATURES],
        "prediction": float(lgbm.predict(row[FEATURES].to_frame().T.astype("float32"))[0]),
    })
(APP_LIB / "forecast-fixture.json").write_text(json.dumps(fixture, indent=1))
print(f"Wrote {len(fixture)} parity rows")
""")

code("""
# Tables for RESULTS.md
results = {
    "overall": overall.round(3).to_dict(orient="index"),
    "by_city": by_city.round(3).to_dict(orient="index"),
    "by_horizon": by_horizon.loc[[1, 6, 12, 24]].round(2).to_dict(orient="index"),
    "by_horizon_all": by_horizon.round(2).to_dict(orient="index"),
    "category_by_horizon": horizon_categories.round(3).to_dict(orient="index"),
    "splits": {k: {"rows": int(v.rows), "start": str(v.start), "end": str(v.end)} for k, v in split_table.iterrows()},
    "cleaning": {k: int(v) for k, v in steps.items()},
    "kept": CITIES, "dropped": DROPPED, "coverage": check.round(3).to_dict(orient="index"),
    "lightgbm": {"trees": int(best.trees), "num_leaves": int(best.num_leaves), "min_child_samples": int(best.min_child_samples)},
    "weather_checks": weather_checks.round(4).to_dict(orient="index"), "live_gain": LIVE_GAIN,
    "ridge_alpha": best_alpha, "top_features": importance.tail(8)[::-1].round(3).to_dict(),
}
(ROOT / "results.json").write_text(json.dumps(results, indent=2, default=str))
print("Saved ml/results.json")
""")

md("""
## Summary

The numbers above (and in `ml/RESULTS.md`) are the verdict. EDITH uses this model **only** where it was tested and
shown to help: within 50 km of a kept city, with fresh station readings. Everywhere else, and whenever readings are
stale, it falls back to Open-Meteo exactly as before.
""")

notebook = nbf.v4.new_notebook()
notebook["cells"] = cells
notebook["metadata"]["kernelspec"] = {"name": "python3", "display_name": "Python 3", "language": "python"}
out = Path(__file__).resolve().parent / "EDITH_forecast.ipynb"
nbf.write(notebook, out)
print(f"Wrote {out} ({len(cells)} cells)")
