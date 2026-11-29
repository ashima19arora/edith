import { describe, expect, it } from "vitest";
import type { FamilyProfile } from "./family";
import { forecastFromHours, type ForecastHour } from "./forecast";
import { TIPS_TEXT } from "./labels";
import { commutesOn, personalTips, usualBlocks, type MoveTip, type PurifierTip } from "./tips";
import type { Checkin, SetupAnswers, TimeBlock } from "./types";

const setup: SetupAnswers = {
  location: { lat: 28.6, lng: 77, area: "Dwarka" },
  people: 4,
  homeType: "flat",
  pets: { dog: 1, cat: 0, bird: 0, other: 0 },
  extraCare: ["elderly"],
  trip: { kind: "office", kmOneWay: 12, daysPerWeek: 5, mode: "metro" },
  outdoorBlocks: ["morning", "evening"],
  exercise: "evenings",
  acs: 1,
  acHoursBand: "4-6",
  cooking: "lpg",
  cylinderLasts: "2",
  purifier: "one",
  billBand: null,
  diet: "veg",
  nonVegFrequency: "rarely",
  ordersPerWeek: "none",
  flights: { domestic: "0", international: "0" },
};

const NOW = "2026-11-03T22:00"; // Tuesday night, so the tips are about Wednesday
const TOMORROW = "2026-11-04";

function day(date: string, aqi: (hour: number) => number): ForecastHour[] {
  return Array.from({ length: 24 }, (_, h) => ({
    time: `${date}T${String(h).padStart(2, "0")}:00`,
    aqi: aqi(h),
    category: aqi(h) > 300 ? "Very Poor" : aqi(h) > 200 ? "Poor" : "Moderate",
    pm25: aqi(h) / 2,
  }));
}

// Smoggy rush hours and a bad late night; clean early morning and early afternoon.
const smoggy = day(TOMORROW, (h) => ([8, 9, 10, 17, 18, 21, 22, 23].includes(h) ? 320 : [6, 7, 12, 13, 14, 15].includes(h) ? 150 : 250));
const dadi: FamilyProfile = { id: "1", kind: "elder", name: "Dadi", careNeeds: [], outdoorBlocks: [] } as unknown as FamilyProfile;

function checkin(date: string, outdoorBlocks: TimeBlock[]): Checkin {
  return {
    date,
    meals: [],
    trips: [],
    energy: { acDayHours: 0, acNight: "off", heaterHours: 0, geyser: "no" },
    deliveries: { food: 0, grocery: 0, parcel: 0 },
    outdoorBlocks,
    missionStatus: null,
    co2Breakdown: { electricity: 0, cooking: 0, travel: 0, food: 0, deliveries: 0, oneOffs: 0 },
    livesKept: 5,
  };
}

const tips = (overrides: Partial<Parameters<typeof personalTips>[0]> = {}) =>
  personalTips({ setup, forecast: smoggy, checkins: [], profiles: [dadi], now: NOW, ...overrides });

describe("personal tips", () => {
  it("picks the most useful few, best first", () => {
    expect(tips().map((t) => t.kind)).toEqual(["purifier", "exercise", "commute"]);
  });

  it("moves the commute to a cleaner hour and says how much it saves", () => {
    const commute = tips().find((t) => t.kind === "commute") as MoveTip;
    expect(commute).toMatchObject({ day: "tomorrow", leg: "out", usualHour: 9, bestHour: 7, usualAqi: 320, bestAqi: 150, mode: "metro" });
    expect(commute.cut).toBeCloseTo(1 - 150 / 320);
    expect(TIPS_TEXT.commute(commute)).toBe(
      "Your 9 am metro ride tomorrow hits AQI ~320. Leaving at 7 am (AQI ~150) cuts your exposure by ~53%.",
    );
  });

  it("finds the cleanest hour for a workout", () => {
    const exercise = tips().find((t) => t.kind === "exercise") as MoveTip;
    expect(exercise).toMatchObject({ usualHour: 18, bestHour: 6, exercise: "evenings" });
    expect(TIPS_TEXT.exercise(exercise)).toBe(
      "Your usual evening workout tomorrow is in AQI ~320. 6 am–7 am is the cleanest hour (AQI ~150), ~53% less exposure.",
    );
  });

  it("starts the purifier before the air turns Very Poor, naming who it's for", () => {
    const purifier = tips()[0] as PurifierTip;
    expect(purifier).toMatchObject({ kind: "purifier", turnHour: 21, turnAqi: 320, startMinutes: 20 * 60 + 30, who: ["Dadi"] });
    expect(TIPS_TEXT.purifier(purifier)).toBe(
      "Air turns Very Poor around 9 pm tomorrow night (AQI ~320). Start the purifier at 8:30 pm so the room is clean before Dadi sleeps.",
    );
  });

  it("only gives the purifier tip to homes with one and someone who needs care", () => {
    expect(tips({ setup: { ...setup, purifier: "no" } }).some((t) => t.kind === "purifier")).toBe(false);
    expect(tips({ setup: { ...setup, extraCare: ["none"] }, profiles: [] }).some((t) => t.kind === "purifier")).toBe(false);
    const unnamed = tips({ profiles: [] }).find((t) => t.kind === "purifier") as PurifierTip;
    expect(TIPS_TEXT.purifier(unnamed)).toContain("before everyone sleep.");
  });

  it("names the dog when there's room for its tip", () => {
    const dog = tips({ setup: { ...setup, exercise: "no", purifier: "no" }, profiles: [{ ...dadi, kind: "pet", petType: "dog", name: "Eva" } as FamilyProfile] })
      .find((t) => t.kind === "dog") as MoveTip;
    expect(TIPS_TEXT.dog(dog)).toBe("Walk Eva at 6 am tomorrow, the cleanest hour (AQI ~150, against ~320 at 6 pm).");
  });

  it("keeps only tips about you while travelling", () => {
    expect(tips({ away: true }).map((t) => t.kind)).toEqual(["exercise"]);
  });

  it("says nothing on a clean day, or with no forecast", () => {
    expect(tips({ forecast: day(TOMORROW, () => 80) })).toEqual([]);
    expect(tips({ forecast: [] })).toEqual([]);
  });

  it("drops a change too small to matter", () => {
    // Usual hour 320, best 280: a 12% cut isn't worth a tip.
    expect(tips({ forecast: day(TOMORROW, (h) => (h === 9 || h === 18 ? 320 : 280)), setup: { ...setup, purifier: "no" } })).toEqual([]);
  });

  it("skips the commute for home workers and on days off", () => {
    expect(tips({ setup: { ...setup, trip: { ...setup.trip, kind: "wfh" } } }).some((t) => t.kind === "commute")).toBe(false);
    expect(commutesOn(setup, "2026-11-07")).toBe(false); // Saturday, 5-day week
    expect(commutesOn({ ...setup, trip: { ...setup.trip, daysPerWeek: 6 } }, "2026-11-07")).toBe(true);
    expect(commutesOn(setup, "2026-11-04")).toBe(true);
  });

  it("uses this week's check-ins for when someone is out", () => {
    const week = ["2026-10-30", "2026-10-31", "2026-11-01", "2026-11-02"].map((d) => checkin(d, ["early", "night"]));
    expect(usualBlocks(setup, week, "2026-11-03").sort()).toEqual(["early", "night"]);
    expect(usualBlocks(setup, week.slice(0, 2), "2026-11-03")).toEqual(["morning", "evening"]);
  });

  it("never suggests an hour that's already gone today", () => {
    const today = day("2026-11-04", (h) => (h === 18 ? 340 : h === 9 ? 150 : 300));
    const dog = tips({ now: "2026-11-04T16:00", forecast: today, setup: { ...setup, exercise: "no", purifier: "no", trip: { ...setup.trip, kind: "wfh" } } });
    // 9 am was cleanest but has passed; 5 pm (300) is less than 12% better than 6 pm, so no tip.
    expect(dog).toEqual([]);
  });

  it("plans for later today when the usual time hasn't come yet", () => {
    const morning = "2026-11-04T05:00";
    const commute = tips({ now: morning }).find((t) => t.kind === "commute") as MoveTip;
    expect(commute.day).toBe("today");
  });
});

describe("forecast", () => {
  it("turns hourly readings into an hourly index", () => {
    const [hour] = forecastFromHours([{ time: "2026-11-04T09:00", concentrations: { pm25: 120, pm10: 200, no2: 40 } }]);
    expect(hour).toMatchObject({ time: "2026-11-04T09:00", pm25: 120 });
    expect(hour.aqi).toBeGreaterThan(200);
    expect(forecastFromHours([{ time: "2026-11-04T09:00", concentrations: {} }])).toEqual([]);
  });
});
