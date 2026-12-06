// One storage interface: guests use localStorage, signed-in users use Supabase. UI code doesn't care which.

import { createClient } from "./supabase/client";
import type { XpEvent } from "./checkin";
import { cleanDetails } from "./bill-read";
import type { SampleData } from "./sample";
import type { Bill, Checkin, Co2Breakdown, MissionStatus, Mode, OneOff, SetupAnswers } from "./types";

export interface Profile {
  displayName: string | null;
  mode: Mode;
  onboarded: boolean;
}

export interface MissionEntry {
  date: string;
  missionId: string;
  accepted: boolean;
  savedKg: number;
  savedInr: number;
  status?: MissionStatus;
}

export interface Store {
  getProfile(): Promise<Profile>;
  saveProfile(changes: Partial<Profile>): Promise<void>;
  getSetup(): Promise<SetupAnswers | null>;
  saveSetup(answers: SetupAnswers): Promise<void>;
  getCheckins(): Promise<Checkin[]>;
  getOneOffs(): Promise<OneOff[]>;
  getBills(): Promise<Bill[]>;
  getMission(date: string): Promise<MissionEntry | null>;
  saveMission(entry: MissionEntry): Promise<void>;
  getXp(): Promise<number>;
  saveCheckin(checkin: Checkin): Promise<void>;
  addXp(events: XpEvent[]): Promise<void>;
  saveBill(bill: Bill): Promise<void>;
  saveOneOff(oneOff: OneOff): Promise<void>;
  getXpKinds(): Promise<string[]>;
}

export type Account = { kind: "user"; id: string; email: string | null } | { kind: "guest" };

const GUEST_KEY = "edith.guest";
const PROFILE_KEY = "edith.profile";
const SETUP_KEY = "edith.setup";
const CHECKINS_KEY = "edith.checkins";
const ONE_OFFS_KEY = "edith.oneOffs";
const BILLS_KEY = "edith.bills";
// Postgres (on select) and PostgREST (on insert) codes for a column that isn't there yet.
const MISSING_COLUMN = ["42703", "PGRST204"];
const missingColumn = (error: { code?: string } | null) => !!error?.code && MISSING_COLUMN.includes(error.code);
const MISSIONS_KEY = "edith.missions";
const XP_KEY = "edith.xp";
const SAMPLE_KEY = "edith.sample";
const SAMPLE_BACKUP_KEY = "edith.sampleBackup";
// Everything sample mode replaces, put back exactly as it was on exit.
const GUEST_DATA_KEYS = [GUEST_KEY, PROFILE_KEY, SETUP_KEY, CHECKINS_KEY, ONE_OFFS_KEY, BILLS_KEY, MISSIONS_KEY, XP_KEY, "edith.mode", "edith.setupDraft", "edith.billCardSeen"];
const NEW_PROFILE: Profile = { displayName: null, mode: "hero", onboarded: false };

function readJson<T>(key: string): T | null {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null; // Corrupt data shouldn't lock anyone out
  }
}

const guestStore: Store = {
  async getProfile() {
    return { ...NEW_PROFILE, ...readJson<Profile>(PROFILE_KEY) };
  },
  async saveProfile(changes) {
    const profile = { ...NEW_PROFILE, ...readJson<Profile>(PROFILE_KEY), ...changes };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  },
  async getSetup() {
    return readJson<SetupAnswers>(SETUP_KEY);
  },
  async saveSetup(answers) {
    localStorage.setItem(SETUP_KEY, JSON.stringify(answers));
  },
  async getCheckins() {
    return readJson<Checkin[]>(CHECKINS_KEY) ?? [];
  },
  async getOneOffs() {
    return readJson<OneOff[]>(ONE_OFFS_KEY) ?? [];
  },
  async getBills() {
    return (readJson<Bill[]>(BILLS_KEY) ?? []).map((bill) => ({ ...bill, details: cleanDetails(bill.details) }));
  },
  async getMission(date) {
    return (readJson<MissionEntry[]>(MISSIONS_KEY) ?? []).find((m) => m.date === date && m.accepted) ?? null;
  },
  async saveMission(entry) {
    const others = (readJson<MissionEntry[]>(MISSIONS_KEY) ?? [])
      .filter((m) => !(m.date === entry.date && m.missionId === entry.missionId))
      .map((m) => (entry.accepted && m.date === entry.date ? { ...m, accepted: false } : m));
    localStorage.setItem(MISSIONS_KEY, JSON.stringify([...others, entry]));
  },
  async getXp() {
    return (readJson<{ xp: number }[]>(XP_KEY) ?? []).reduce((sum, event) => sum + event.xp, 0);
  },
  async saveCheckin(checkin) {
    const others = (readJson<Checkin[]>(CHECKINS_KEY) ?? []).filter((c) => c.date !== checkin.date);
    localStorage.setItem(CHECKINS_KEY, JSON.stringify([...others, checkin]));
  },
  async addXp(events) {
    localStorage.setItem(XP_KEY, JSON.stringify([...(readJson<XpEvent[]>(XP_KEY) ?? []), ...events]));
  },
  async saveBill(bill) {
    localStorage.setItem(BILLS_KEY, JSON.stringify([...(readJson<Bill[]>(BILLS_KEY) ?? []), bill]));
  },
  async saveOneOff(oneOff) {
    localStorage.setItem(ONE_OFFS_KEY, JSON.stringify([...(readJson<OneOff[]>(ONE_OFFS_KEY) ?? []), oneOff]));
  },
  async getXpKinds() {
    return (readJson<XpEvent[]>(XP_KEY) ?? []).map((event) => event.kind);
  },
};

function userStore(id: string): Store {
  const supabase = createClient()!;
  return {
    async getProfile() {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, mode, onboarded")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return NEW_PROFILE;
      return { displayName: data.display_name, mode: data.mode, onboarded: data.onboarded };
    },
    async saveProfile(changes) {
      const row: Record<string, unknown> = { id };
      if (changes.displayName !== undefined) row.display_name = changes.displayName;
      if (changes.mode !== undefined) row.mode = changes.mode;
      if (changes.onboarded !== undefined) row.onboarded = changes.onboarded;
      const { error } = await supabase.from("profiles").upsert(row);
      if (error) throw error;
    },
    async getSetup() {
      const { data, error } = await supabase
        .from("user_setup")
        .select("answers")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      return (data?.answers as SetupAnswers | undefined) ?? null;
    },
    async saveSetup(answers) {
      const { error } = await supabase.from("user_setup").upsert({
        user_id: id,
        answers,
        lat: answers.location.lat,
        lng: answers.location.lng,
        area: answers.location.area,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    async getCheckins() {
      const { data, error } = await supabase.from("checkins").select("*").eq("user_id", id).order("date");
      if (error) throw error;
      return (data ?? []).map(
        (row): Checkin => ({
          date: row.date,
          meals: row.meals,
          trips: row.trips,
          energy: row.energy,
          deliveries: row.deliveries,
          outdoorBlocks: row.outdoor_blocks,
          missionStatus: row.mission_status,
          co2Breakdown: row.co2_breakdown as Co2Breakdown,
          livesKept: Number(row.lives_kept),
          inGoTime: row.in_go_time,
        }),
      );
    },
    async getOneOffs() {
      const { data, error } = await supabase.from("one_offs").select("date, kind, details, co2_kg").eq("user_id", id);
      if (error) throw error;
      return (data ?? []).map((row): OneOff => ({ date: row.date, kind: row.kind, details: row.details, co2Kg: Number(row.co2_kg) }));
    },
    async getBills() {
      // Yours, and your household's. Before migration 0004 there's no details column, so fall back.
      const columns = "period_start, period_end, units, source";
      const query = (select: string) => supabase.from("bills").select(select).order("created_at", { ascending: false });
      let result = await query(`${columns}, details`);
      if (missingColumn(result.error)) result = await query(columns);
      if (result.error) throw result.error;
      const rows = (result.data ?? []) as unknown as { period_start: string; period_end: string; units: number; source: Bill["source"]; details?: unknown }[];
      return rows.map(
        (row): Bill => ({
          periodStart: row.period_start,
          periodEnd: row.period_end,
          units: Number(row.units),
          source: row.source,
          details: cleanDetails(row.details),
        }),
      );
    },
    async getMission(date) {
      const { data, error } = await supabase
        .from("missions_log")
        .select("mission_id, accepted, saved_kg, saved_inr")
        .eq("user_id", id)
        .eq("date", date)
        .eq("accepted", true)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return { date, missionId: data.mission_id, accepted: data.accepted, savedKg: Number(data.saved_kg), savedInr: Number(data.saved_inr) };
    },
    async saveMission(entry) {
      if (entry.accepted) {
        const { error: clearError } = await supabase
          .from("missions_log")
          .update({ accepted: false })
          .eq("user_id", id)
          .eq("date", entry.date)
          .neq("mission_id", entry.missionId);
        if (clearError) throw clearError;
      }
      const { error } = await supabase.from("missions_log").upsert(
        {
          user_id: id,
          date: entry.date,
          mission_id: entry.missionId,
          accepted: entry.accepted,
          saved_kg: entry.savedKg,
          saved_inr: entry.savedInr,
          status: entry.status ?? null,
        },
        { onConflict: "user_id,date,mission_id" },
      );
      if (error) throw error;
    },
    async getXp() {
      const { data, error } = await supabase.from("xp_events").select("xp").eq("user_id", id);
      if (error) throw error;
      return (data ?? []).reduce((sum, event) => sum + event.xp, 0);
    },
    async saveCheckin(c) {
      const { error } = await supabase.from("checkins").upsert(
        {
          user_id: id,
          date: c.date,
          meals: c.meals,
          trips: c.trips,
          energy: c.energy,
          deliveries: c.deliveries,
          outdoor_blocks: c.outdoorBlocks,
          mission_status: c.missionStatus,
          co2_breakdown: c.co2Breakdown,
          lives_kept: c.livesKept,
          in_go_time: c.inGoTime ?? false,
        },
        { onConflict: "user_id,date" },
      );
      if (error) throw error;
    },
    async addXp(events) {
      if (events.length === 0) return;
      const { error } = await supabase.from("xp_events").insert(events.map((e) => ({ ...e, user_id: id })));
      if (error) throw error;
    },
    async saveOneOff(o) {
      const { error } = await supabase.from("one_offs").insert({ user_id: id, date: o.date, kind: o.kind, details: o.details, co2_kg: o.co2Kg });
      if (error) throw error;
    },
    async getXpKinds() {
      const { data, error } = await supabase.from("xp_events").select("kind").eq("user_id", id);
      if (error) throw error;
      return (data ?? []).map((event) => event.kind);
    },
    async saveBill(bill) {
      const row: Record<string, unknown> = { user_id: id, period_start: bill.periodStart, period_end: bill.periodEnd, units: bill.units, source: bill.source };
      let { error } = await supabase.from("bills").insert(bill.details ? { ...row, details: bill.details } : row);
      // Before migration 0004 the details can't be kept, but the units still count for the footprint.
      if (missingColumn(error) && bill.details) ({ error } = await supabase.from("bills").insert(row));
      if (error) throw error;
    },
  };
}

const AUTH_WAIT_MS = 5000;
let authStalled = false; // Once Supabase stops answering, later screens don't wait for it again

// A network can leave this request hanging forever, and every screen waits on it. Past the limit, carry on without it.
async function signedInUser(supabase: NonNullable<ReturnType<typeof createClient>>) {
  if (authStalled) return null;
  const timeout = new Promise<"stalled">((resolve) => setTimeout(() => resolve("stalled"), AUTH_WAIT_MS));
  const user = supabase.auth.getUser().then(({ data }) => data.user, () => null);
  const result = await Promise.race([user, timeout]);
  if (result === "stalled") {
    authStalled = true;
    return null;
  }
  return result;
}

export function isSample(): boolean {
  return localStorage.getItem(SAMPLE_KEY) !== null;
}

export function startSample(data: SampleData) {
  if (!isSample()) {
    const backup = Object.fromEntries(GUEST_DATA_KEYS.map((key) => [key, localStorage.getItem(key)]));
    localStorage.setItem(SAMPLE_BACKUP_KEY, JSON.stringify(backup));
  }
  localStorage.setItem(SAMPLE_KEY, "1");
  localStorage.setItem(GUEST_KEY, "1");
  localStorage.setItem("edith.mode", "hero");
  localStorage.setItem(PROFILE_KEY, JSON.stringify({ displayName: "Sample", mode: "hero", onboarded: true }));
  localStorage.setItem(SETUP_KEY, JSON.stringify(data.setup));
  localStorage.setItem(CHECKINS_KEY, JSON.stringify(data.checkins));
  localStorage.setItem(ONE_OFFS_KEY, JSON.stringify(data.oneOffs));
  localStorage.setItem(BILLS_KEY, JSON.stringify(data.bills));
  localStorage.setItem(XP_KEY, JSON.stringify(data.xp));
  localStorage.removeItem(MISSIONS_KEY);
}

export function endSample() {
  if (!isSample()) return;
  const backup = readJson<Record<string, string | null>>(SAMPLE_BACKUP_KEY) ?? {};
  for (const key of GUEST_DATA_KEYS) {
    const value = backup[key];
    if (typeof value === "string") localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  }
  localStorage.removeItem(SAMPLE_BACKUP_KEY);
  localStorage.removeItem(SAMPLE_KEY);
}

export async function getAccount(): Promise<Account | null> {
  // Sample mode never reaches a real account, even if this browser is signed in.
  if (isSample()) return { kind: "guest" };
  const supabase = createClient();
  if (supabase) {
    const user = await signedInUser(supabase);
    if (user) return { kind: "user", id: user.id, email: user.email ?? null };
  }
  return localStorage.getItem(GUEST_KEY) ? { kind: "guest" } : null;
}

// When a guest signs in for the first time, their answers move to the new account.
export async function adoptGuestData(account: Account): Promise<void> {
  if (account.kind !== "user" || !localStorage.getItem(GUEST_KEY) || isSample()) return;
  const store = userStore(account.id);
  const profile = await store.getProfile();
  if (!profile.onboarded) {
    const setup = readJson<SetupAnswers>(SETUP_KEY);
    const guest = readJson<Profile>(PROFILE_KEY);
    if (setup && guest?.onboarded) {
      await store.saveSetup(setup);
      await store.saveProfile({ mode: guest.mode, onboarded: true });
      for (const mission of readJson<MissionEntry[]>(MISSIONS_KEY) ?? []) await store.saveMission(mission);
      for (const checkin of readJson<Checkin[]>(CHECKINS_KEY) ?? []) await store.saveCheckin(checkin);
      for (const bill of readJson<Bill[]>(BILLS_KEY) ?? []) await store.saveBill(bill);
      for (const oneOff of readJson<OneOff[]>(ONE_OFFS_KEY) ?? []) await store.saveOneOff(oneOff);
      await store.addXp(readJson<XpEvent[]>(XP_KEY) ?? []);
    }
  }
  localStorage.removeItem(GUEST_KEY);
}

export async function signInWithGoogle(): Promise<void> {
  endSample();
  const supabase = createClient();
  if (!supabase) throw new Error("Supabase is not configured");
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (isSample()) return endSample(); // Leaves sample mode only, so a real sign-in underneath stays
  await createClient()?.auth.signOut();
  localStorage.removeItem(GUEST_KEY);
}

// A signed-in user's own rows. Family tables are left alone: other members share them.
const USER_TABLES = ["checkins", "one_offs", "bills", "missions_log", "xp_events", "badges", "user_setup"];

// Every key EDITH keeps on this device starts with "edith.".
export function clearDeviceData(storage: Pick<Storage, "length" | "key" | "removeItem"> = localStorage) {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith("edith.")) keys.push(key);
  }
  for (const key of keys) storage.removeItem(key);
}

// "Start over": wipes your data, signs you out and clears this device, so the first-run flow begins again.
// Checks the real sign-in even in sample mode, so an account underneath is cleared too.
export async function clearAllData(): Promise<void> {
  const supabase = createClient();
  const user = supabase ? await signedInUser(supabase) : null;
  if (supabase && !user && authStalled) throw new Error("Couldn't reach your account");
  if (supabase && user) {
    for (const table of USER_TABLES) {
      const { error } = await supabase.from(table).delete().eq("user_id", user.id);
      if (error) throw error;
    }
    const { error } = await supabase.from("profiles").upsert({ id: user.id, mode: "hero", onboarded: false });
    if (error) throw error;
    await supabase.auth.signOut();
  }
  clearDeviceData();
}

export function startGuest() {
  endSample();
  localStorage.setItem(GUEST_KEY, "1");
}

export function storeFor(account: Account): Store {
  return account.kind === "user" ? userStore(account.id) : guestStore;
}
