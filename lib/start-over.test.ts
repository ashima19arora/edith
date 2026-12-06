import { describe, expect, it } from "vitest";
import { clearDeviceData } from "./storage";

function fakeStorage(entries: Record<string, string>) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    removeItem: (key: string) => void data.delete(key),
  };
}

describe("clearDeviceData", () => {
  it("removes every EDITH key, including sample mode and dated missions", () => {
    const storage = fakeStorage({
      "edith.guest": "1",
      "edith.setup": "{}",
      "edith.checkins": "[]",
      "edith.sample": "1",
      "edith.sampleBackup": "{}",
      "edith.mission.2026-12-06": "walk",
      "edith.locationChoice": "\"no\"",
    });
    clearDeviceData(storage);
    expect(storage.data.size).toBe(0);
  });

  it("leaves other sites' and libraries' keys alone", () => {
    const storage = fakeStorage({ "edith.profile": "{}", "sb-abc-auth-token": "x", theme: "dark" });
    clearDeviceData(storage);
    expect([...storage.data.keys()]).toEqual(["sb-abc-auth-token", "theme"]);
  });
});
