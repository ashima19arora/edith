"use client";

import { useEffect } from "react";
import { BILL_INSIGHTS_TEXT as TEXT } from "@/lib/labels";
import type { Account } from "@/lib/storage";
import { useMode } from "@/lib/theme";
import type { Bill, Checkin, SetupAnswers } from "@/lib/types";
import { BillCapture } from "./bill-capture";
import { BillInsights } from "./bill-insights";

interface BillModalProps {
  account: Account;
  bills: Bill[];
  checkins: Checkin[];
  setup: SetupAnswers;
  today: string;
  month: string; // The month a new bill most likely covers
  onSaved: (bill: Bill) => void;
  onClose: () => void;
}

export function BillModal({ account, bills, checkins, setup, today, month, onSaved, onClose }: BillModalProps) {
  const mode = useMode();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <section className="diwali-sheet bill-sheet" role="dialog" aria-modal="true" aria-label={TEXT.title[mode]} onClick={(e) => e.stopPropagation()}>
        <span className="sheet-handle" aria-hidden="true" />
        <header className="sheet-head">
          <h2>{TEXT.title[mode]}</h2>
          <button type="button" className="sheet-close" aria-label={TEXT.close} onClick={onClose}>✕</button>
        </header>
        <div className="sheet-body">
          <BillInsights bills={bills} checkins={checkins} setup={setup} today={today} />
          <BillCapture
            key={bills.length}
            account={account}
            month={month}
            bills={bills}
            heading={TEXT.snapNew}
            className="home-bill bi-capture"
            onSaved={onSaved}
          />
        </div>
      </section>
    </div>
  );
}
