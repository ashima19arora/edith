"use client";

import { useMemo } from "react";
import { checkBill, decodeBill, latestBill, planBill, type CheckRow, type Plan } from "@/lib/bill";
import { currentCalibration } from "@/lib/checkin";
import { BILL_INSIGHTS_TEXT as TEXT, LABELS } from "@/lib/labels";
import { useMode } from "@/lib/theme";
import type { Bill, Checkin, Mode, SetupAnswers } from "@/lib/types";
import { useRephrased } from "@/lib/use-rephrased";

interface BillInsightsProps {
  bills: Bill[];
  checkins: Checkin[];
  setup: SetupAnswers;
  today: string;
}

// Decode, Check and Plan for the latest bill. The pop-up on Base and the Footprint tab both use this.
export function BillInsights({ bills, checkins, setup, today }: BillInsightsProps) {
  const mode = useMode();
  const bill = latestBill(bills);
  const plan = useMemo(
    () => (bill ? planBill({ bill, checkins, setup, today, calibration: currentCalibration(bills, checkins, setup) }) : null),
    [bill, bills, checkins, setup, today],
  );

  if (!bill || !plan) {
    return (
      <div className="bi-empty">
        <strong>{TEXT.emptyTitle}</strong>
        <p>{TEXT.emptyText}</p>
      </div>
    );
  }

  const d = bill.details;
  return (
    <div className="bill-insights">
      <p className="bi-meta">
        {d?.discom && <b>{TEXT.discom[d.discom]}</b>}
        <span>{TEXT.billFor(bill.units, bill.periodStart, bill.periodEnd)}</span>
        {d?.dueDate && <span>{TEXT.dueBy(d.dueDate)}</span>}
      </p>
      {d ? (
        <>
          <Decode bill={bill} mode={mode} />
          <Check rows={checkBill(bill)} mode={mode} />
        </>
      ) : (
        <p className="bi-note">{TEXT.manualOnly}</p>
      )}
      <PlanSection plan={plan} mode={mode} />
    </div>
  );
}

function Decode({ bill, mode }: { bill: Bill; mode: Mode }) {
  const lines = decodeBill(bill.details);
  if (lines.length === 0) return null;
  return (
    <section className="bi-section">
      <p className="ctag">{TEXT.decode.title[mode]}</p>
      <ul className="bi-rows">
        {lines.map((line) => (
          <li key={line.key} className={line.key === "totalPayable" ? "bi-total" : ""}>
            <span>
              <strong>{TEXT.decode.names[line.key]}</strong>
              <small>{TEXT.decode.why[line.key]()}</small>
            </span>
            <b>{line.key === "subsidy" ? `−${TEXT.amount(line.amount)}` : TEXT.amount(line.amount)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STATUS_MARK = { ok: "✓", differs: "!", estimate: "≈", unchecked: "–" } as const;

function rowNote(row: CheckRow): string {
  if (row.status === "ok") return TEXT.check.ok;
  if (row.reason === "noLoad") return TEXT.check.noLoad;
  if (row.reason === "ppac") return TEXT.check.ppac;
  if (row.reason === "belowFloor") return TEXT.check.belowFloor(row.expected ?? 0);
  if (row.reason === "unverified") return TEXT.check.estimate(row.expected ?? 0);
  if (row.reason === "partsMissing") return TEXT.check.partsMissing(row.expected ?? 0);
  return TEXT.check.differs(row.printed, row.expected ?? 0);
}

function Check({ rows, mode }: { rows: CheckRow[]; mode: Mode }) {
  const differing = rows.filter((r) => r.status === "differs").length;
  const summary = rows.length === 0 ? TEXT.check.nothing : differing ? TEXT.check.someDiffer(differing) : TEXT.check.allOk;
  return (
    <section className="bi-section">
      <p className="ctag">{TEXT.check.title[mode]}</p>
      <p className={differing ? "bi-summary warn" : "bi-summary"}>{summary}</p>
      {rows.length > 0 && (
        <ul className="bi-rows bi-checks">
          {rows.map((row) => (
            <li key={row.key} className={`bi-${row.status}`}>
              <i aria-hidden="true">{STATUS_MARK[row.status]}</i>
              <span>
                <strong>{TEXT.decode.names[row.key]}</strong>
                <small>{rowNote(row)}</small>
              </span>
              <b>{TEXT.amount(row.printed)}</b>
            </li>
          ))}
        </ul>
      )}
      <p className="bi-source">{TEXT.check.source}</p>
    </section>
  );
}

function planLines(plan: Plan): string[] {
  const t = TEXT.plan;
  const limit = plan.limit ? t.limitName(plan.limit.kind, plan.limit.units) : null;
  const headline = !limit
    ? t.noLimitLine(plan.projected)
    : plan.over > 0
      ? t.overLine(plan.projected, plan.over, limit, plan.extraInr)
      : t.underLine(plan.projected, -plan.over, limit);
  const lines = [headline];
  if (plan.dailyTarget !== null) lines.push(t.target(plan.dailyTarget, plan.remaining));
  if (plan.cuts.length) {
    lines.push(
      plan.over > 0
        ? plan.cutsGetUnder ? t.cutsUnder(plan.cutsUnits) : t.cutsShort(plan.cutsUnits)
        : t.cutsTotal(plan.cutsUnits, plan.cutsInr),
    );
  }
  return lines;
}

function PlanSection({ plan, mode }: { plan: Plan; mode: Mode }) {
  const t = TEXT.plan;
  const [headline, target, together] = useRephrased(planLines(plan));
  return (
    <section className="bi-section">
      <p className="ctag">{t.title[mode]}</p>
      {plan.stale && <p className="bi-note">{t.stale}</p>}
      <p className={plan.over > 0 ? "bi-headline over" : "bi-headline"}>{headline}</p>
      {plan.dailyTarget !== null && <p className="bi-target">{target}</p>}
      <p className="bi-sub">{plan.checkinDays >= 3 ? t.basisCheckins(plan.checkinDays) : t.basisBill}</p>

      <p className="bi-label">{LABELS.cuts[mode]}</p>
      {plan.cuts.length ? (
        <>
          <ul className="bi-rows bi-cuts">
            {plan.cuts.map((cut) => (
              <li key={cut.kind}>
                <span><strong>{t.cutName[cut.kind]}</strong></span>
                <b>{t.cutSaves(cut.units, cut.inr)}</b>
              </li>
            ))}
          </ul>
          <p className={plan.cutsGetUnder ? "bi-together good" : "bi-together"}>{together}</p>
        </>
      ) : (
        <p className="bi-sub">{t.noCuts}</p>
      )}
      <p className="bi-source">{t.estimateNote}</p>
    </section>
  );
}
