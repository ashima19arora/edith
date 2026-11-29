"use client";

import { useState } from "react";
import { overlappingBill } from "@/lib/bill";
import type { BillRead } from "@/lib/bill-read";
import { XP } from "@/lib/factors";
import { BILL_INSIGHTS_TEXT, BILL_TEXT as TEXT } from "@/lib/labels";
import { storeFor, type Account } from "@/lib/storage";
import { nowIST } from "@/lib/time";
import { useMode } from "@/lib/theme";
import type { Bill } from "@/lib/types";
import { CameraIcon } from "./art";

const MAX_SIDE = 1600;
const MAX_PDF_BYTES = 3_000_000; // A PDF can't be shrunk here, and has to fit the upload limit

// Phone photos are large, so shrink them to fit the upload limit while keeping the text readable.
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

function base64Of(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function monthRange(month: string) {
  const [year, m] = month.split("-").map(Number);
  return { periodStart: `${month}-01`, periodEnd: new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10) };
}

// A PDF goes as it is. A photo is shrunk; if the browser can't open it (some HEIC photos), the
// original goes instead when it's small enough. Null when it's too big to send.
async function prepare(file: File, pdf: boolean): Promise<{ image: string; mime: string } | null> {
  if (pdf) return { image: await base64Of(file), mime: "application/pdf" };
  try {
    return { image: await shrink(file), mime: "image/jpeg" };
  } catch {
    if (file.size > MAX_PDF_BYTES || !file.type.startsWith("image/")) return null;
    return { image: await base64Of(file), mime: file.type };
  }
}

interface BillCaptureProps {
  account: Account;
  month: string; // The month this bill most likely covers
  className: string;
  estimate?: (month: string) => number | null;
  bills?: Bill[]; // Yours and your household's, so one bill is never added twice
  heading?: string;
  onDone?: () => void;
  onSaved?: (bill: Bill) => void;
  onExisting?: (bill: Bill) => void; // The household already had this bill
}

export function BillCapture({ account, month, className, estimate, bills = [], heading, onDone, onSaved, onExisting }: BillCaptureProps) {
  const mode = useMode();
  const [state, setState] = useState<"idle" | "reading" | "manual">("idle");
  const [units, setUnits] = useState("");
  const [saved, setSaved] = useState<Bill | null>(null);
  const [existing, setExisting] = useState<Bill | null>(null);
  const [error, setError] = useState("");

  async function save(bill: Bill) {
    try {
      const store = storeFor(account);
      // A family member may have added it already: the footprint counts one bill per home, once.
      // Ask the store again rather than trusting what the screen loaded earlier.
      const latest = await store.getBills().catch(() => bills);
      const already = overlappingBill(latest, bill);
      if (already) {
        setExisting(already);
        onExisting?.(already);
        return;
      }
      await store.saveBill(bill);
      await store.addXp([{ date: nowIST().date, kind: "bill", xp: XP.bill }]);
      setSaved(bill);
      onDone?.();
      onSaved?.(bill);
    } catch {
      setState("manual");
      setError(TEXT.saveFailed);
    }
  }

  async function picked(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    // This card can sit low on the page, behind the nav, so bring the result into view.
    event.target.closest("section")?.scrollIntoView({ block: "center" });
    const pdf = file.type === "application/pdf";
    if (pdf && file.size > MAX_PDF_BYTES) {
      setState("manual");
      return setError(TEXT.tooBig);
    }
    setState("reading");
    setError("");
    try {
      const upload = await prepare(file, pdf);
      if (!upload) {
        setState("manual");
        return setError(TEXT.tooBig);
      }
      const response = await fetch("/api/bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(upload),
      });
      if (!response.ok) throw new Error("Couldn't read the bill");
      const read = (await response.json()) as BillRead;
      // Dates that couldn't be read fall back to the month this bill most likely covers.
      const period = read.periodStart && read.periodEnd ? { periodStart: read.periodStart, periodEnd: read.periodEnd } : monthRange(month);
      await save({ units: read.units, ...period, details: read.details, source: "photo" });
    } catch {
      setState("manual");
      setError(TEXT.readFailed);
    }
  }

  function submitManual(event: React.FormEvent) {
    event.preventDefault();
    const value = Number(units);
    if (!(value > 0 && value <= 100_000)) return setError(TEXT.badUnits);
    save({ units: value, ...monthRange(month), source: "manual" });
  }

  if (existing) {
    return (
      <section className={`${className} bill-read`} role="status">
        <div>
          <p className="bill-read-tag">{TEXT.readTag}</p>
          <p className="bill-read-note">{BILL_INSIGHTS_TEXT.alreadyAdded(existing.periodEnd.slice(0, 7))}</p>
        </div>
      </section>
    );
  }

  if (saved) {
    const billMonth = saved.periodEnd.slice(0, 7);
    const estimated = estimate?.(billMonth) ?? null;
    return (
      <section className={`${className} bill-read`} role="status">
        <div>
          <p className="bill-read-tag">{TEXT.readTag}</p>
          <p className="bill-read-units">{TEXT.readUnits(Math.round(saved.units), billMonth)}</p>
          {estimated !== null && <p className="bill-read-note">{TEXT.readNote(Math.round(estimated))}</p>}
        </div>
      </section>
    );
  }

  return (
    <section className={className}>
      <span className="bill-icon" aria-hidden="true"><CameraIcon /></span>
      {state === "manual" ? (
        <form className="bill-manual" onSubmit={submitManual}>
          <p className="bill-error" role="alert">{error}</p>
          <div>
            <input
              className="text-input"
              inputMode="numeric"
              value={units}
              placeholder={TEXT.unitsPlaceholder}
              aria-label={TEXT.unitsPlaceholder}
              onChange={(e) => setUnits(e.target.value)}
            />
            <button type="submit" className="bill-btn">{TEXT.saveButton}</button>
          </div>
        </form>
      ) : (
        <>
          <p className="bill-text">
            <strong>{heading ?? TEXT.title[mode]}</strong> {TEXT.text[mode]}
          </p>
          <label className="bill-btn">
            {state === "reading" ? TEXT.reading : TEXT.button[mode]}
            <input
              type="file"
              accept="image/*,application/pdf"
              className="sr-only"
              disabled={state === "reading"}
              onChange={picked}
            />
          </label>
        </>
      )}
    </section>
  );
}
