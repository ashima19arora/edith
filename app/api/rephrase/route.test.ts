import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

function post(body: unknown) {
  return POST(new NextRequest("http://localhost/api/rephrase", { method: "POST", body: JSON.stringify(body) }));
}

function geminiSays(text: string) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ candidates: [{ content: { parts: [{ text }] } }] })));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const lines = ["You're on track for ~238 units.", "Keep below 5.1 units a day for the next 18 days."];

describe("rephrase route", () => {
  it("returns the lines as they are without a key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect(await (await post({ lines })).json()).toEqual({ lines });
  });

  it("keeps only rewording with the same figures", async () => {
    vi.stubEnv("GEMINI_API_KEY", "key");
    vi.stubEnv("GEMINI_MODEL", "test-model");
    geminiSays(JSON.stringify({ lines: ["Heading for about 238 units.", "Stay under 5 units a day."] }));
    expect(await (await post({ lines })).json()).toEqual({ lines: ["Heading for about 238 units.", lines[1]] });
  });

  it("rejects bad input", async () => {
    expect((await post({ lines: [] })).status).toBe(400);
    expect((await post({ lines: "hi" })).status).toBe(400);
  });
});
