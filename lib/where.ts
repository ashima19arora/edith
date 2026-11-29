// Home vs where you are now. Home (setup.location) drives the commute, footprint, bill and family,
// and never changes on its own. Where you are now drives only the air screens, forecast and air tips.
// The current spot stays in this browser; it's never sent to Supabase.

import { straightLineKm } from "./distance";
import { LOCATION_TEXT } from "./labels";
import { placeName } from "./place";
import type { SetupAnswers } from "./types";

// Further than this from home, the air screens show the air where you are.
export const AWAY_KM = 25;

const CHOICE_KEY = "edith.locationChoice"; // "yes" or "no": asked once, remembered
const HERE_KEY = "edith.here";
const REFRESH_MS = 10 * 60_000; // Open or focus refreshes it, but not more often than this

export interface Here {
  lat: number;
  lng: number;
  name: string | null;
  at: number;
}

export interface AirPlace {
  lat: number | null;
  lng: number | null;
  area: string; // The name to show
  away: boolean; // You're far from home right now
  showingHome: boolean; // Away, but looking at home's air by choice
  hereName: string | null;
  homeArea: string;
}

// Which place the air screens use. Near home, or with no current spot, it's home exactly as before.
export function airPlace(home: SetupAnswers["location"], here: Here | null, preferHome: boolean): AirPlace {
  const homeView = { lat: home.lat, lng: home.lng, area: home.area, homeArea: home.area, hereName: here?.name ?? null };
  if (!here || home.lat == null || home.lng == null) return { ...homeView, away: false, showingHome: false };
  const away = straightLineKm(home.lat, home.lng, here.lat, here.lng) > AWAY_KM;
  if (!away) return { ...homeView, away: false, showingHome: false };
  if (preferHome) return { ...homeView, away: true, showingHome: true };
  return { lat: here.lat, lng: here.lng, area: here.name ?? LOCATION_TEXT.here, homeArea: home.area, hereName: here.name, away: true, showingHome: false };
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or full storage: the app still works from home's location
  }
}

export function locationChoice(): "yes" | "no" | null {
  return read<"yes" | "no">(CHOICE_KEY);
}

export function setLocationChoice(choice: "yes" | "no") {
  write(CHOICE_KEY, choice);
  if (choice === "no") {
    try {
      localStorage.removeItem(HERE_KEY);
    } catch {
      // Nothing saved to remove
    }
  }
}

export function savedHere(): Here | null {
  return read<Here>(HERE_KEY);
}

// Asks the browser for the current spot. Null if it's denied or unavailable; a denial is remembered.
export function locate(force = false): Promise<Here | null> {
  const saved = savedHere();
  if (!force && saved && Date.now() - saved.at < REFRESH_MS) return Promise.resolve(saved);
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const near = saved && straightLineKm(saved.lat, saved.lng, coords.latitude, coords.longitude) < 2;
        const name = near ? saved.name : await placeName(coords.latitude, coords.longitude);
        const here = { lat: coords.latitude, lng: coords.longitude, name, at: Date.now() };
        write(HERE_KEY, here);
        resolve(here);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) setLocationChoice("no");
        resolve(null);
      },
      { maximumAge: REFRESH_MS, timeout: 10_000 },
    );
  });
}
