"use client";

import { useEffect } from "react";
import type { ElectricitySplit } from "@/lib/footprint";
import { ELECTRICITY_TEXT as TEXT } from "@/lib/labels";
import { useMode } from "@/lib/theme";

interface ElectricitySheetProps {
  split: ElectricitySplit[];
  kg: number; // This month's electricity CO₂ for this person
  share: number; // Of their footprint, 0-1
  biggest: boolean;
  onBill: () => void;
  onClose: () => void;
}

// Where the home's electricity went this month, opened from the Electricity row on Footprint.
export function ElectricitySheet({ split, kg, share, biggest, onBill, onClose }: ElectricitySheetProps) {
  const mode = useMode();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const kgText = kg < 10 ? kg.toFixed(1) : String(Math.round(kg));
  const top = split[0]?.kwh ?? 0;
  return (
    <div className="sheet-overlay" onClick={onClose}>
      <section className="diwali-sheet bill-sheet elec-sheet" role="dialog" aria-modal="true" aria-label={TEXT.title[mode]} onClick={(e) => e.stopPropagation()}>
        <span className="sheet-handle" aria-hidden="true" />
        <header className="sheet-head">
          <h2>{TEXT.title[mode]}</h2>
          <button type="button" className="sheet-close" aria-label={TEXT.close} onClick={onClose}>✕</button>
        </header>
        <div className="sheet-body">
          <p className="bi-meta elec-lead">
            {(biggest ? TEXT.biggest : TEXT.share)(kgText, Math.round(share * 100))}
          </p>
          <section className="bi-section">
            <p className="ctag">{TEXT.splitTitle}</p>
            {split.length ? (
              <ul className="elec-rows">
                {split.map((s) => (
                  <li key={s.appliance}>
                    <p>
                      <strong>{TEXT.appliance[s.appliance]}</strong>
                      <span>{TEXT.usage(s.kwh, Math.round(s.share * 100))}</span>
                    </p>
                    <div className="elec-bar" aria-hidden="true"><i style={{ width: `${top > 0 ? (s.kwh / top) * 100 : 0}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="bi-sub">{TEXT.none}</p>
            )}
            <p className="bi-source">{TEXT.note}</p>
          </section>
          <button type="button" className="cta elec-bill" onClick={onBill}>{TEXT.seeBill}</button>
        </div>
      </section>
    </div>
  );
}
