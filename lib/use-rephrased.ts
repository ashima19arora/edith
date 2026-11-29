"use client";

import { useEffect, useState } from "react";

// Shows the computed lines straight away, then swaps in Gemini's rewording when it arrives.
export function useRephrased(lines: string[]): string[] {
  const key = JSON.stringify(lines);
  const [reworded, setReworded] = useState<{ key: string; lines: string[] } | null>(null);

  useEffect(() => {
    if (lines.length === 0) return;
    let live = true;
    fetch("/api/rephrase", { method: "POST", headers: { "Content-Type": "application/json" }, body: `{"lines":${key}}` })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { lines?: unknown } | null) => {
        const got = data?.lines;
        if (live && Array.isArray(got) && got.length === lines.length && got.every((l) => typeof l === "string")) {
          setReworded({ key, lines: got });
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
    // `key` stands for `lines`, so a new array with the same text doesn't refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return reworded?.key === key ? reworded.lines : lines;
}
