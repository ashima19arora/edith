"use client";

import { useEffect, useMemo, useState } from "react";
import type { FamilyProfile } from "@/lib/family";
import { getHourlyForecast, type ForecastHour, type ForecastLocation } from "@/lib/forecast";
import { TIPS_TEXT as TEXT } from "@/lib/labels";
import { personalTips, type PersonalTip } from "@/lib/tips";
import type { Checkin, SetupAnswers } from "@/lib/types";
import { useRephrased } from "@/lib/use-rephrased";

// The sentence for a tip, with every figure from lib/tips.ts.
export function tipText(tip: PersonalTip): string {
  if (tip.kind === "purifier") return TEXT.purifier(tip);
  if (tip.kind === "commute") return TEXT.commute(tip);
  if (tip.kind === "exercise") return TEXT.exercise(tip);
  return TEXT.dog(tip);
}

// Tips for this home from the forecast. Empty until the forecast arrives, or if none apply.
// `location` is where the air should be read: where you are now, which may not be home.
export function usePersonalTips(
  setup: SetupAnswers | null,
  checkins: Checkin[],
  profiles: FamilyProfile[],
  now: string,
  location?: ForecastLocation,
  away = false,
): PersonalTip[] {
  const [forecast, setForecast] = useState<ForecastHour[]>([]);
  const lat = location?.lat ?? setup?.location.lat ?? null;
  const lng = location?.lng ?? setup?.location.lng ?? null;
  const ready = !!setup;

  useEffect(() => {
    if (!ready) return;
    let live = true;
    getHourlyForecast({ lat, lng }).then((hours) => live && setForecast(hours));
    return () => {
      live = false;
    };
  }, [ready, lat, lng]);

  return useMemo(
    () => (setup ? personalTips({ setup, forecast, checkins, profiles, now, away }) : []),
    [setup, forecast, checkins, profiles, now, away],
  );
}

export function PersonalTipList({ tips, className }: { tips: PersonalTip[]; className?: string }) {
  const lines = useRephrased(tips.map(tipText));
  if (tips.length === 0) return null;
  return (
    <ul className={`personal-tips ${className ?? ""}`}>
      {lines.map((line, i) => (
        <li key={`${tips[i]?.kind}-${i}`}>{line}</li>
      ))}
    </ul>
  );
}
