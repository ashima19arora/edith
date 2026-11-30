# EDITH forecast model: results

**EDITH: AI-powered air quality forecasting and household footprint tracker**
Part 5: correcting Open-Meteo's PM2.5 forecast for eight Indian cities with ground-station data.

Full method, code and charts: [`EDITH_forecast.ipynb`](EDITH_forecast.ipynb). Data: [`fetch_data.py`](fetch_data.py).

## Headline

On the held-out test set (the most recent six months, 31 May – 30 Nov 2026), EDITH's LightGBM model's
average error is **54.5% lower than raw Open-Meteo** (MAE 7.4 vs 16.2 µg/m³), and it puts the hour in the right
CPCB AQI category **79.5%** of the time against Open-Meteo's **63.9%**. It beats Open-Meteo in **all eight
cities** and at **every horizon from 1 to 24 hours**.

EDITH now uses the model within 50 km of these cities when stations have recent readings, and falls back to
Open-Meteo everywhere else. Because OpenAQ's station feed arrives about 6 hours late, what people see in the app
is the model 6–24 hours ahead. There it is **52.1% more accurate** than Open-Meteo even when fed weather forecast a
full day earlier (52.3% with the archive weather); the app shows the lower figure, rounded down to **52%**.

## Data

| Source | What | Period used |
|---|---|---|
| OpenAQ v3 (CPCB stations) | Hourly PM2.5, 6 stations per city, city average per hour | 18 Feb 2025 – 30 Nov 2026 |
| Open-Meteo air quality (CAMS) | Hourly PM2.5 forecast at each city centre: the baseline | same |
| Open-Meteo weather archive | Temperature, humidity, wind, rain, boundary-layer height. For this period its default is **ECMWF IFS stitched from the first hours of each forecast run**, not ERA5 (checked: the default matches `models=ecmwf_ifs` exactly) | same |
| Open-Meteo Previous Runs API | The same weather (minus boundary-layer height) as forecast **a day earlier** | same, for the weather check |

**Why the window starts in February 2025, not August 2022.** OpenAQ holds no Indian CPCB data between
1 Nov 2022 and 18 Feb 2025: the older station feeds stop in October 2022, and OpenAQ's re-registered CPCB feed
(new sensor ids) starts on 18 Feb 2025. This was checked station by station. The window still covers a full
winter (Nov 2025 – Feb 2026), two stubble-burning and Diwali seasons, and a monsoon.

**Coverage.** All eight cities kept (none dropped). Each has station PM2.5 for **93%** of hours over the window
and **93%** in the test period, from 6 CPCB or state-board stations each (individual stations 68–92%). Almost all
missing hours are **OpenAQ outages affecting every city at once** (1,038 hours, 6.6%), the longest 10 days from
10 Jan 2026 and 3.5 days from 23 Oct 2026. Only 71 hours (0.5%) are local gaps.

**Cleaning** (per station, before averaging):

| Step | Readings left | Removed |
|---|---:|---:|
| Raw station readings | 652,306 | |
| Impossible values (≤ 0 or > 1,000 µg/m³) | 647,314 | 4,992 |
| Spikes (> 4× the 24-hour median and > 300) | 646,401 | 913 |
| Stuck sensors (same value 6+ hours) | 638,266 | 8,135 |

Gaps of up to 3 hours in the city average are filled by straight-line interpolation; longer gaps are left
missing and those hours are dropped. Missing boundary-layer heights are filled with the city × month × hour median.

## Set-up

* **Task**: from the latest station hour *t*, forecast PM2.5 for each of the next 24 hours. One model, with the
  horizon as a feature.
* **Features (28)**: Open-Meteo PM2.5 for the target hour and now; station PM2.5 now, 1/3/6/24 hours ago and
  6/24-hour averages; Open-Meteo's current error; weather at the target hour; hour, weekday, month (raw and
  sine/cosine); a Diwali ±3-day flag; city.
* **Split by time** (forecasts issued every 3 hours; a forecast belongs to the period of its issue time, and
  ones whose target crosses into the next period are dropped):

| Period | Issue times | Rows |
|---|---|---:|
| Train | 20 Feb – 30 Dec 2025 | 440,386 |
| Validation | 31 Dec 2025 – 30 May 2026 | 186,519 |
| Test | 31 May – 30 Nov 2026 | 249,942 |

* **Tuning on validation only**: Ridge α = 100; LightGBM (L1 objective) 250 trees × 31 leaves, at least 50 rows
  per leaf, chosen from a 4-setting grid with early stopping. Final models refit on train + validation. The test
  set was used once.

## Test results

### Overall

| Model | MAE (µg/m³) | RMSE | R² | AQI-category accuracy |
|---|---:|---:|---:|---:|
| Persistence ("same as now") | 10.3 | 19.8 | 0.56 | 73.4% |
| **Open-Meteo (raw)** | 16.2 | 28.1 | 0.10 | 63.9% |
| Ridge regression | 8.7 | 15.4 | 0.73 | 76.3% |
| Random Forest | 7.9 | 14.5 | 0.76 | 78.4% |
| **LightGBM (EDITH model)** | **7.4** | **13.8** | **0.78** | **79.5%** |

### By city (MAE, µg/m³)

| City | Open-Meteo | Persistence | LightGBM | Reduction vs Open-Meteo |
|---|---:|---:|---:|---:|
| Kolkata | 16.7 | 7.5 | 5.6 | 67% |
| Delhi | 38.7 | 21.8 | 16.0 | 59% |
| Lucknow | 19.2 | 12.2 | 8.3 | 57% |
| Ahmedabad | 16.4 | 12.1 | 7.9 | 52% |
| Hyderabad | 9.4 | 5.0 | 4.5 | 52% |
| Bengaluru | 10.5 | 7.9 | 5.4 | 48% |
| Mumbai | 9.0 | 6.9 | 4.9 | 45% |
| Chennai | 10.1 | 9.0 | 6.5 | 35% |

### By forecast horizon (MAE, µg/m³, and AQI-category accuracy)

| Hours ahead | Persistence | Open-Meteo | LightGBM | LightGBM category accuracy |
|---:|---:|---:|---:|---:|
| 1 | **3.6** | 16.4 | 5.1 | 86.0% |
| 6 | 10.0 | 16.2 | **7.1** | 80.2% |
| 12 | 11.9 | 16.2 | **7.7** | 78.5% |
| 24 | 9.7 | 16.2 | **8.0** | 77.4% |

### Does the weather input flatter the results?

Training and the main test use Open-Meteo's archived weather for the target hour, which is stitched from the first
hours of each forecast run, so it is close to what happened. The app only has a forecast made up to ~30 hours
earlier. To check this doesn't flatter the results, the test was repeated with each row's weather replaced by the
forecast made **a full day earlier** (harsher than the app's), the model was retrained on that, and an ablation
dropped target-hour weather entirely:

| Check (test set) | MAE | Open-Meteo MAE | Better than Open-Meteo, 1–24 h | Better, 6–24 h (what the app shows) |
|---|---:|---:|---:|---:|
| Deployed model, archive weather (main result) | 7.39 | 16.24 | 54.5% | 52.3% |
| **Deployed model, day-ahead weather** | **7.42** | 16.24 | 54.3% | **52.1%** |
| Retrained on day-ahead weather | 7.44 | 16.24 | 54.2% | 52.0% |
| No target-hour weather at all | 7.54 | 16.24 | 53.6% | 51.1% |

The weather source changes the error by at most 0.15 µg/m³: the model's skill comes mainly from recent station
readings and Open-Meteo's PM2.5. Boundary-layer height is not archived day-ahead, so the day-ahead rows keep the
archive value; the no-weather ablation covers that case. The app shows the **lower** of the deployed model's two
live estimates (52.1%), rounded down to 52%.

### What the model relies on

By share of LightGBM's total gain: the station's **24-hour average** (49%), **PM2.5 now** (11%), **Open-Meteo's
forecast for the target hour** (11%), the 6-hour average (5%), then humidity, hour of day, boundary-layer height
and Open-Meteo's current error. In words: start from what the air has recently been, then use Open-Meteo's sense
of how it will change.

## What the results say, honestly

* **The gain is real and broad**: every city, every horizon, and every metric improves on raw Open-Meteo.
* **Open-Meteo's error is systematic** (figure 08): it under-predicts Delhi by about 51 µg/m³ in winter but
  over-predicts it by about 41 in summer, and runs high in Kolkata and Lucknow in winter. That is a pattern a model
  trained on local stations can learn.
* **For the next 1–2 hours, "same as now" is better** (MAE 3.6 vs 5.1 at 1 hour; 5.5 vs 5.7 at 2 hours). The
  model wins from 3 hours on. This is expected (air rarely changes much in an hour) and a natural improvement
  would be to show the latest reading for the first hour or two.
* **Random Forest edges LightGBM in Hyderabad** (4.39 vs 4.51 MAE), the cleanest city, where errors are small for
  every model. LightGBM is best overall and in the other seven cities, so it is the one deployed.

## Limitations

* **Open-Meteo's baseline is somewhat flattered.** Its history is stitched from daily runs, so for past dates it is
  a short-range forecast, which is why its error barely changes with horizon (16.2–16.4 at 1 and 24 hours). In live
  use its 24-hour-ahead forecast is a little worse, so the real gain at long horizons should be at least this large.
* **Only 21 months of ground truth**, because of OpenAQ's gap. One full winter in training + validation; more
  winters would make the model sturdier.
* **City averages, not streets.** The model predicts the mean of six CPCB stations.
* **OpenAQ is about 6 hours late.** Its CPCB feed (hourly values and raw readings alike) lagged 5–6 hours when
  checked on 30 Nov 2026. So the app issues each forecast from a reading ~6 hours old, and people see the model
  6–24 hours ahead (52.1–52.3% better than Open-Meteo on the test set) rather than 1–24. With no reading in the last
  8 hours, EDITH falls back to Open-Meteo. A faster feed (CPCB's own portal) would let the app use the short
  horizons too.

## Deployment in EDITH

* Exported to JavaScript with m2cgen: [`lib/forecast-model.js`](../lib/forecast-model.js), **621 KB** (indentation
  stripped; same 250-tree model). JavaScript and Python predictions match exactly on 200 test rows.
* [`lib/forecast-meta.json`](../lib/forecast-meta.json): cities and their station sensors, feature order, test
  metrics, `use_model: true`.
* `/api/air` uses the model when the location is within **50 km** of one of the eight cities and the stations have
  a reading from the last **8 hours** (OpenAQ's feed runs ~6 hours behind). Station readings, the city-centre forecast and weather are cached for 30
  minutes. Otherwise, and on any error, it serves Open-Meteo exactly as before.
* The Smog Forecast card says **"EDITH model · 52% more accurate than standard forecast"** (the improvement on the
  6–24 hour horizons the app actually serves, with day-ahead weather: 52.1%, rounded down) or **"Standard forecast"**.
* Checked end to end on 1 Dec 2026: Delhi, Dwarka (18 km out), Mumbai and Kolkata get the EDITH model; Jaipur
  (no trained city within 50 km) gets the standard forecast.
* Tests: the TypeScript feature builder and the JS model reproduce the notebook's features and predictions on 12
  real test rows; fallback rules are tested separately.

## Figures (`ml/figures/`)

| File | Shows |
|---|---|
| `01_missing_data_map.png` | Station coverage by city and month (January 2026 outage visible) |
| `02_pm25_by_month.png` | PM2.5 by month per city: the winter peak |
| `03_hour_of_day.png` | Hour-of-day profile: worst at night, cleanest mid-afternoon |
| `04_diwali_stubble.png` | Delhi, October–November 2025 and 2026: stubble season and Diwali |
| `05_wind_and_mixing_height.png` | PM2.5 falls as wind speed and boundary-layer height rise |
| `06_correlation_heatmap.png` | Correlations between PM2.5, Open-Meteo and weather |
| `07_open_meteo_vs_actual.png` | Open-Meteo vs station PM2.5, per city |
| `08_open_meteo_bias.png` | Open-Meteo bias by city and season |
| `09_error_by_city.png` | Test MAE by city: Open-Meteo, persistence, EDITH model |
| `10_error_by_horizon.png` | Test MAE by hours ahead, all five models |
| `11_feature_importance.png` | LightGBM feature importance (top 15) |
| `12_example_week.png` | Delhi, last test week: 6-hour-ahead forecasts vs actual |
