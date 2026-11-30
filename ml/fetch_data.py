"""Downloads everything the EDITH forecast notebook needs, and caches it so reruns don't refetch.

Three sources, for eight Indian cities, hourly, from 10 Aug 2022 (the first day Open-Meteo has
air-quality history) to yesterday:

1. Ground truth: PM2.5 from reference-grade monitoring stations (CPCB and state boards) via
   OpenAQ v3. Needs a free key in the OPENAQ_API_KEY environment variable.
2. Baseline: Open-Meteo's air-quality PM2.5 for each city centre (CAMS global model).
3. Weather: Open-Meteo's historical weather for each city centre (ECMWF IFS for this period), plus the same
   variables as forecast a day earlier, to test the model on the kind of weather input the app really has.

Run:  ml/.venv/Scripts/python ml/fetch_data.py            (all sources)
      ml/.venv/Scripts/python ml/fetch_data.py --only meteo  (no key needed)

Output (tidy, one row per city per hour, times in IST):
  ml/data/openaq_stations.csv     which stations were used, per city
  ml/data/openaq_pm25.parquet     station-level hourly PM2.5
  ml/data/open_meteo_aq.parquet   Open-Meteo PM2.5 per city
  ml/data/weather.parquet         weather per city (Open-Meteo's archive; for 2022 onwards its default is
                                  ECMWF IFS, stitched from the first hours of each forecast run, not ERA5)
  ml/data/weather_day_ahead.parquet  the same weather as forecast a day earlier, for the harsher test
  ml/data/sample/                 a small CSV slice of each, committed so the repo shows the shape
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
import requests

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
RAW = DATA / "raw"  # Cached API responses; git-ignored
SAMPLE = DATA / "sample"

START = date(2022, 8, 10)  # Open-Meteo air-quality history begins here (1 Aug 2022 is empty)
# OpenAQ holds no Indian CPCB data between 1 Nov 2022 and 18 Feb 2025: the old station feeds stop in
# Oct 2022 and OpenAQ's new CPCB feed (new sensor ids) starts on 18 Feb 2025. Checked station by station,
# 30 Nov 2026. Ground truth therefore starts here, and the notebook models this window only.
OPENAQ_START = date(2025, 2, 18)
END = date.today() - timedelta(days=1)
IST = "Asia/Kolkata"

# City centres (approximate, WGS 84). Stations are searched within 25 km, OpenAQ's maximum radius.
CITIES: dict[str, tuple[float, float]] = {
    "Delhi": (28.6139, 77.2090),
    "Mumbai": (19.0760, 72.8777),
    "Kolkata": (22.5726, 88.3639),
    "Chennai": (13.0827, 80.2707),
    "Bengaluru": (12.9716, 77.5946),
    "Hyderabad": (17.3850, 78.4867),
    "Ahmedabad": (23.0225, 72.5714),
    "Lucknow": (26.8467, 80.9462),
}

OPENAQ = "https://api.openaq.org/v3"
PM25_PARAMETER_ID = 2  # OpenAQ's id for PM2.5 in µg/m³
STATIONS_PER_CITY = 6  # Enough for a city average while keeping the download under an hour
SEARCH_RADIUS_M = 25_000
REQUEST_GAP_S = 1.9  # About 31 requests a minute: under both OpenAQ limits (60/min, 2000/hour)

def load_env_local() -> None:
    """Reads keys from the app's .env.local (git-ignored) so they don't have to be set in the shell.
    A variable already set in the shell wins."""
    env_file = ROOT.parent / ".env.local"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        name, sep, value = line.strip().partition("=")
        if sep and name and not name.startswith("#") and value.strip():
            os.environ.setdefault(name.strip(), value.strip().strip('"').strip("'"))


load_env_local()

session = requests.Session()
session.headers["User-Agent"] = "EDITH-forecast-research/1.0"
_last_request = 0.0


def log(message: str) -> None:
    print(message, flush=True)


# --- Open-Meteo ---------------------------------------------------------------------------------


def year_chunks(start: date, end: date):
    """[start, end] split at year boundaries, so each request stays a sensible size."""
    current = start
    while current <= end:
        chunk_end = min(date(current.year, 12, 31), end)
        yield current, chunk_end
        current = chunk_end + timedelta(days=1)


def cached_get_json(url: str, params: dict, cache_file: Path, *, final: bool) -> dict:
    """GET with an on-disk cache. Chunks that may still change (the current year) are refetched."""
    if final and cache_file.exists():
        return json.loads(cache_file.read_text())
    for attempt in range(5):
        response = session.get(url, params=params, timeout=120)
        if response.status_code == 429:
            time.sleep(30 * (attempt + 1))
            continue
        response.raise_for_status()
        data = response.json()
        cache_file.parent.mkdir(parents=True, exist_ok=True)
        cache_file.write_text(json.dumps(data))
        return data
    raise RuntimeError(f"Gave up on {url} after repeated rate limits")


def fetch_open_meteo_aq() -> pd.DataFrame:
    frames = []
    for city, (lat, lng) in CITIES.items():
        for chunk_start, chunk_end in year_chunks(START, END):
            data = cached_get_json(
                "https://air-quality-api.open-meteo.com/v1/air-quality",
                {
                    "latitude": lat,
                    "longitude": lng,
                    "hourly": "pm2_5",
                    "start_date": chunk_start.isoformat(),
                    "end_date": chunk_end.isoformat(),
                    "timezone": IST,
                },
                RAW / "open_meteo_aq" / f"{city}_{chunk_start}_{chunk_end}.json",
                final=chunk_end < END - timedelta(days=7),
            )
            hourly = data["hourly"]
            frames.append(pd.DataFrame({"city": city, "time": hourly["time"], "om_pm25": hourly["pm2_5"]}))
        log(f"  Open-Meteo air quality: {city} done")
    frame = pd.concat(frames, ignore_index=True)
    frame["time"] = pd.to_datetime(frame["time"])  # Already local IST, no offset
    return frame


WEATHER_VARS = [
    "temperature_2m",
    "relative_humidity_2m",
    "wind_speed_10m",
    "wind_direction_10m",
    "precipitation",
    "boundary_layer_height",
]


def fetch_weather() -> pd.DataFrame:
    frames = []
    for city, (lat, lng) in CITIES.items():
        for chunk_start, chunk_end in year_chunks(START, END):
            data = cached_get_json(
                "https://archive-api.open-meteo.com/v1/archive",
                {
                    "latitude": lat,
                    "longitude": lng,
                    "hourly": ",".join(WEATHER_VARS),
                    "start_date": chunk_start.isoformat(),
                    "end_date": chunk_end.isoformat(),
                    "timezone": IST,
                },
                RAW / "weather" / f"{city}_{chunk_start}_{chunk_end}.json",
                final=chunk_end < END - timedelta(days=7),
            )
            hourly = data["hourly"]
            frames.append(pd.DataFrame({"city": city, "time": hourly["time"], **{v: hourly.get(v) for v in WEATHER_VARS}}))
        log(f"  Weather: {city} done")
    frame = pd.concat(frames, ignore_index=True)
    frame["time"] = pd.to_datetime(frame["time"])
    return frame


DAY_AHEAD_VARS = [v for v in WEATHER_VARS if v != "boundary_layer_height"]  # Not archived day-ahead


def fetch_day_ahead_weather() -> pd.DataFrame:
    """Weather as forecast one full day earlier (Open-Meteo's Previous Runs API, `*_previous_day1`). The default
    archives are stitched from the first hours of each forecast run, so they are kinder than the forecasts the
    app sees (up to ~30 hours ahead). Day-ahead forecasts are a harsher test: if the model holds up on them, its
    live accuracy is at least that good. Boundary-layer height is not archived day-ahead, so it is left out."""
    frames = []
    for city, (lat, lng) in CITIES.items():
        for chunk_start, chunk_end in year_chunks(OPENAQ_START, END):
            data = cached_get_json(
                "https://previous-runs-api.open-meteo.com/v1/forecast",
                {
                    "latitude": lat,
                    "longitude": lng,
                    "hourly": ",".join(f"{v}_previous_day1" for v in DAY_AHEAD_VARS),
                    "start_date": chunk_start.isoformat(),
                    "end_date": chunk_end.isoformat(),
                    "timezone": IST,
                },
                RAW / "weather_day_ahead" / f"{city}_{chunk_start}_{chunk_end}.json",
                final=chunk_end < END - timedelta(days=7),
            )
            hourly = data["hourly"]
            frames.append(pd.DataFrame({"city": city, "time": hourly["time"], **{v: hourly.get(f"{v}_previous_day1") for v in DAY_AHEAD_VARS}}))
        log(f"  Day-ahead weather: {city} done")
    frame = pd.concat(frames, ignore_index=True)
    frame["time"] = pd.to_datetime(frame["time"])
    return frame


# --- OpenAQ -------------------------------------------------------------------------------------


def openaq_get(path: str, params: dict) -> dict:
    """One OpenAQ request, spaced to respect the rate limits and retried on 429 and server errors."""
    global _last_request
    key = os.environ.get("OPENAQ_API_KEY")
    if not key:
        sys.exit("OPENAQ_API_KEY is not set. Create a free key at https://explore.openaq.org/register and set it first.")
    for attempt in range(6):
        wait = REQUEST_GAP_S - (time.monotonic() - _last_request)
        if wait > 0:
            time.sleep(wait)
        _last_request = time.monotonic()
        response = session.get(f"{OPENAQ}{path}", params=params, headers={"X-API-Key": key}, timeout=120)
        if response.status_code == 429 or response.status_code >= 500:
            retry = int(response.headers.get("Retry-After", 0) or 0) or 20 * (attempt + 1)
            log(f"    OpenAQ {response.status_code}, waiting {retry}s")
            time.sleep(retry)
            continue
        if response.status_code == 401:
            sys.exit("OpenAQ rejected the key (401). Check OPENAQ_API_KEY.")
        response.raise_for_status()
        return response.json()
    raise RuntimeError(f"OpenAQ kept failing for {path}")


def parse_utc(value: str | None) -> datetime | None:
    return datetime.fromisoformat(value.replace("Z", "+00:00")) if value else None


def sensor_meta(sensor_id: int) -> dict:
    """A sensor's own first and last reading and how many it has, cached."""
    cache = RAW / "openaq" / "sensors" / f"{sensor_id}.json"
    if cache.exists():
        return json.loads(cache.read_text())
    result = openaq_get(f"/sensors/{sensor_id}", {})["results"][0]
    meta = {
        "first": (result.get("datetimeFirst") or {}).get("utc"),
        "last": (result.get("datetimeLast") or {}).get("utc"),
        "count": (result.get("coverage") or {}).get("observedCount") or 0,
    }
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(meta))
    return meta


MAX_CANDIDATES = 14  # Active stations whose sensors are checked per city, to bound the requests


def pick_stations(city: str, lat: float, lng: float) -> list[dict]:
    """Reference-grade, fixed monitors near the city centre that report PM2.5, best coverage first.

    A location can carry several PM2.5 sensors over its life (OpenAQ re-registered CPCB's feed in
    2025), so each candidate's sensors are checked and the one covering the study window is used."""
    cache = RAW / "openaq" / f"locations_{city}.json"
    if cache.exists():
        locations = json.loads(cache.read_text())
    else:
        locations = openaq_get(
            "/locations",
            {"coordinates": f"{lat},{lng}", "radius": SEARCH_RADIUS_M, "parameters_id": PM25_PARAMETER_ID, "limit": 1000},
        )["results"]
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps(locations))

    study_start = datetime.combine(OPENAQ_START, datetime.min.time(), tzinfo=timezone.utc)
    study_end = datetime.combine(END, datetime.min.time(), tzinfo=timezone.utc)
    active = []
    for loc in locations:
        if loc.get("isMobile") or not loc.get("isMonitor"):
            continue  # Low-cost and mobile sensors are not ground truth
        last = parse_utc((loc.get("datetimeLast") or {}).get("utc"))
        if not last or last < study_end - timedelta(days=30):
            continue  # Not reporting any more
        provider = (loc.get("provider") or {}).get("name", "")
        owner = (loc.get("owner") or {}).get("name", "")
        cpcb = any(k in f"{provider} {owner}".lower() for k in ("cpcb", "central pollution", "caaqm"))
        active.append((loc, provider, owner, cpcb))
    # CPCB first, then the nearest: city-centre stations represent the city better than its edges.
    active.sort(key=lambda a: (not a[3], a[0].get("distance") or 0))

    candidates = []
    for loc, provider, owner, cpcb in active[:MAX_CANDIDATES]:
        sensors = [s for s in loc.get("sensors", []) if s.get("parameter", {}).get("id") == PM25_PARAMETER_ID]
        best = None
        for s in sensors:
            meta = sensor_meta(s["id"])
            first, last = parse_utc(meta["first"]), parse_utc(meta["last"])
            if not first or not last:
                continue
            overlap_days = (min(last, study_end) - max(first, study_start)).days
            if overlap_days > 0 and (best is None or overlap_days > best[1]):
                best = (s["id"], overlap_days, meta["count"])
        if not best or best[1] < 365:
            continue  # Under a year inside the window: too little to learn from or test on
        candidates.append(
            {
                "city": city,
                "location_id": loc["id"],
                "sensor_id": best[0],
                "name": loc.get("name"),
                "provider": provider,
                "owner": owner,
                "lat": loc["coordinates"]["latitude"],
                "lng": loc["coordinates"]["longitude"],
                "overlap_days": best[1],
                "readings": best[2],
                "cpcb": cpcb,
            }
        )
    candidates.sort(key=lambda c: (not c["cpcb"], -c["readings"]))
    return candidates[:STATIONS_PER_CITY]


def fetch_sensor_hours(sensor_id: int) -> pd.DataFrame:
    """All hourly PM2.5 values for one sensor in the study period, one cached file per year."""
    frames = []
    for chunk_start, chunk_end in year_chunks(OPENAQ_START, END):
        cache = RAW / "openaq" / "hours" / f"{sensor_id}_{chunk_start}_{chunk_end}.json"
        final = chunk_end < END - timedelta(days=7)
        if final and cache.exists():
            rows = json.loads(cache.read_text())
        else:
            rows, page = [], 1
            while True:
                data = openaq_get(
                    f"/sensors/{sensor_id}/hours",
                    {
                        "datetime_from": f"{chunk_start}T00:00:00Z",
                        "datetime_to": f"{chunk_end + timedelta(days=1)}T00:00:00Z",
                        "limit": 1000,
                        "page": page,
                    },
                )
                results = data.get("results", [])
                rows += [
                    {"utc": r["period"]["datetimeFrom"]["utc"], "pm25": r["value"]}
                    for r in results
                    if r.get("period", {}).get("datetimeFrom")
                ]
                if len(results) < 1000:
                    break
                page += 1
            cache.parent.mkdir(parents=True, exist_ok=True)
            cache.write_text(json.dumps(rows))
        if rows:
            frames.append(pd.DataFrame(rows))
    if not frames:
        return pd.DataFrame(columns=["utc", "pm25"])
    return pd.concat(frames, ignore_index=True)


def fetch_openaq() -> tuple[pd.DataFrame, pd.DataFrame]:
    stations, frames = [], []
    for city, (lat, lng) in CITIES.items():
        picked = pick_stations(city, lat, lng)
        log(f"  OpenAQ {city}: {len(picked)} stations " + ", ".join(f"{s['name']} ({s['provider']})" for s in picked))
        for station in picked:
            hours = fetch_sensor_hours(station["sensor_id"])
            if hours.empty:
                continue
            hours["time"] = pd.to_datetime(hours["utc"], utc=True).dt.tz_convert(IST).dt.tz_localize(None)
            hours["city"] = city
            hours["station_id"] = station["location_id"]
            frames.append(hours[["city", "station_id", "time", "pm25"]])
            log(f"    {station['name']}: {len(hours):,} hours")
        stations += picked
    readings = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=["city", "station_id", "time", "pm25"])
    return pd.DataFrame(stations), readings


# --- Main ---------------------------------------------------------------------------------------


def write_sample(name: str, frame: pd.DataFrame) -> None:
    """A small slice (Delhi and Mumbai, 1-7 Nov 2025: stubble season, inside every source's range) committed
    with the repo so the data's shape is visible."""
    SAMPLE.mkdir(parents=True, exist_ok=True)
    window = (frame["time"] >= "2025-11-01") & (frame["time"] < "2025-11-08") & frame["city"].isin(["Delhi", "Mumbai"])
    frame[window].to_csv(SAMPLE / f"{name}_sample.csv", index=False)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--only", choices=["meteo", "openaq"], help="fetch one source group only")
    args = parser.parse_args()
    DATA.mkdir(exist_ok=True)
    log(f"Study period {START} to {END} (IST)")

    if args.only in (None, "meteo"):
        log("Open-Meteo air quality...")
        aq = fetch_open_meteo_aq()
        aq.to_parquet(DATA / "open_meteo_aq.parquet", index=False)
        write_sample("open_meteo_aq", aq)
        log("Open-Meteo weather...")
        weather = fetch_weather()
        weather.to_parquet(DATA / "weather.parquet", index=False)
        write_sample("weather", weather)
        log("Open-Meteo day-ahead forecast weather (the harsher test)...")
        day_ahead = fetch_day_ahead_weather()
        day_ahead.to_parquet(DATA / "weather_day_ahead.parquet", index=False)
        write_sample("weather_day_ahead", day_ahead)

    if args.only in (None, "openaq"):
        log("OpenAQ stations...")
        stations, readings = fetch_openaq()
        stations.to_csv(DATA / "openaq_stations.csv", index=False)
        readings.to_parquet(DATA / "openaq_pm25.parquet", index=False)
        write_sample("openaq_pm25", readings)
    log("Done.")


if __name__ == "__main__":
    main()
