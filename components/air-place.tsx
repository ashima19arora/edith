"use client";

import { useCallback, useEffect, useState } from "react";
import { LOCATION_TEXT as TEXT } from "@/lib/labels";
import type { SetupAnswers } from "@/lib/types";
import { airPlace, locate, locationChoice, savedHere, setLocationChoice, type AirPlace, type Here } from "@/lib/where";

export interface AirPlaceState extends AirPlace {
  asking: boolean; // Show the one-time question
  allow: () => void;
  decline: () => void;
  toggle: () => void;
}

// Where the air screens look. Refreshes on open and when the app comes back into view.
export function useAirPlace(setup: SetupAnswers | null): AirPlaceState | null {
  const [choice, setChoice] = useState<"yes" | "no" | null | undefined>(undefined);
  const [here, setHere] = useState<Here | null>(null);
  const [preferHome, setPreferHome] = useState(false);

  const refresh = useCallback(async (force = false) => {
    if (locationChoice() !== "yes") return;
    const found = await locate(force);
    if (found) setHere(found);
    else setChoice(locationChoice());
  }, []);

  useEffect(() => {
    // Read on the device after mounting: storage isn't there during server rendering.
    Promise.resolve().then(() => {
      const saved = locationChoice();
      setChoice(saved);
      setHere(saved === "yes" ? savedHere() : null);
      refresh();
    });
    const onFocus = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  if (!setup) return null;
  const place = airPlace(setup.location, choice === "yes" ? here : null, preferHome);
  return {
    ...place,
    asking: choice === null,
    allow: () => {
      setLocationChoice("yes");
      setChoice("yes");
      refresh(true);
    },
    decline: () => {
      setLocationChoice("no");
      setChoice("no");
    },
    toggle: () => setPreferHome((v) => !v),
  };
}

// The one-time question, then a small line whenever you're away from home.
export function AirPlaceBar({ place }: { place: AirPlaceState | null }) {
  if (!place) return null;
  if (place.asking) {
    return (
      <section className="place-ask" role="region" aria-label={TEXT.askTitle}>
        <p>
          <strong>{TEXT.askTitle}</strong> {TEXT.askText}
        </p>
        <div>
          <button type="button" className="place-btn" onClick={place.allow}>{TEXT.allow}</button>
          <button type="button" className="place-link" onClick={place.decline}>{TEXT.notNow}</button>
        </div>
      </section>
    );
  }
  if (!place.away) return null;
  const hereName = place.hereName ?? TEXT.here;
  return (
    <p className="place-line" role="status">
      <span>{place.showingHome ? TEXT.showingHome(place.homeArea, hereName) : TEXT.showing(hereName, place.homeArea)}</span>
      <button type="button" className="place-link" onClick={place.toggle}>
        {place.showingHome ? TEXT.seeHere(hereName) : TEXT.seeHome}
      </button>
    </p>
  );
}
