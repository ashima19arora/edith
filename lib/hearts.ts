// Lung Health, kept simple: the day has five parts, each one a heart. A heart is lost when you're
// outside in that part of the day and its air is Poor or worse. Whole hearts only.

import { hourlyIndex } from "./aqi";
import { TIME_BLOCK_HOURS } from "./factors";
import type { HourlyAir, TimeBlock } from "./types";

export const BLOCKS: TimeBlock[] = ["early", "morning", "afternoon", "evening", "night"];
export const HEARTS = BLOCKS.length;
const POOR_AQI = 201; // CPCB Poor starts here

export interface HeartRow {
  block: TimeBlock;
  aqi: number | null; // Mean hourly index over the block
  lost: boolean;
  planned: boolean; // Still to come today
}

export interface HeartsInfo {
  safe: number;
  rows: HeartRow[]; // Only the parts of the day you're outside in
}

function blockAqi(block: TimeBlock, day: HourlyAir[]): number | null {
  const [start, end] = TIME_BLOCK_HOURS[block];
  const values = day
    .filter((h) => {
      const hour = Number(h.time.slice(11, 13));
      return hour >= start && hour < end;
    })
    .map((h) => hourlyIndex(h)?.aqi)
    .filter((v): v is number => v !== undefined);
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
}

// `outside` is today's check-in if there is one, else the usual routine from setup.
export function heartsToday(outside: TimeBlock[], day: HourlyAir[], now: string): HeartsInfo {
  const hour = Number(now.slice(11, 13));
  const rows = BLOCKS.filter((b) => outside.includes(b)).map((block) => {
    const aqi = blockAqi(block, day);
    return { block, aqi, lost: aqi !== null && aqi >= POOR_AQI, planned: hour < TIME_BLOCK_HOURS[block][0] };
  });
  return { safe: HEARTS - rows.filter((r) => r.lost).length, rows };
}
