// Gemini may reword EDITH's computed lines, but never touch a figure. These checks enforce that:
// a reworded line is used only if it has exactly the same numbers as the original.

export const MAX_LINES = 12;
export const MAX_LINE_LENGTH = 300;

export const REPHRASE_INSTRUCTIONS =
  "You reword short lines for EDITH, a friendly Delhi air and electricity app. Make each line sound " +
  "natural and warm, in plain English, at most 30 words. Keep every number, rupee amount, time and unit " +
  "exactly as written. Do not add, remove, round or change any figure, and do not add new facts or advice. " +
  'Reply as JSON: {"lines": [<one reworded line for each input line, in the same order>]}.';

// Every number in a line, normalised: "₹1,240.50" and "1240.5" both give "1240.5".
export function numbersIn(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, "")))).sort();
}

export function sameFigures(original: string, reworded: string): boolean {
  const a = numbersIn(original);
  const b = numbersIn(reworded);
  return a.length === b.length && a.every((n, i) => n === b[i]);
}

// Keeps each reworded line only if it's sensible and its figures match; otherwise the original.
export function safeRephrase(originals: string[], reworded: unknown): string[] {
  const list = Array.isArray(reworded) ? reworded : [];
  return originals.map((line, i) => {
    const candidate = list[i];
    if (typeof candidate !== "string") return line;
    const clean = candidate.trim();
    if (!clean || clean.length > MAX_LINE_LENGTH || !sameFigures(line, clean)) return line;
    return clean;
  });
}

export function validLines(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_LINES &&
    value.every((l) => typeof l === "string" && l.length > 0 && l.length <= MAX_LINE_LENGTH)
  );
}
