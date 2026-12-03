"use client";

import { useMemo } from "react";
import { checkBill, decodeBill, latestBill, MISREAD_AT, planBill, type CheckRow, type Plan } from "@/lib/bill";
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

  if (!bill) {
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
      {plan ? <PlanSection plan={plan} setup={setup} mode={mode} /> : <p className="bi-note">{TEXT.plan.stale}</p>}
      {d ? (
        <>
          <Check rows={checkBill(bill)} mode={mode} />
          <Decode bill={bill} mode={mode} />
        </>
      ) : (
        <p className="bi-note">{TEXT.manualOnly}</p>
      )}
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

const STATUS_MARK = { ok: "✓", differs: "!", info: "i" } as const;

function rowNote(row: CheckRow): string {
  if (row.reason === "noLoad") return TEXT.check.noLoad;
  if (row.reason === "ppacRate") return TEXT.check.ppacRate(row.expected ?? 0);
  if (row.reason === "notOptedIn") return TEXT.check.notOptedIn(row.expected ?? 0);
  if (row.reason === "partsMissing") return TEXT.check.partsMissing(row.expected ?? 0);
  if (row.status === "ok") return TEXT.check.ok;
  return TEXT.check.differs(row.printed, row.expected ?? 0);
}

function Check({ rows, mode }: { rows: CheckRow[]; mode: Mode }) {
  const differing = rows.filter((r) => r.status === "differs").length;
  const summary =
    rows.length === 0 ? TEXT.check.nothing : differing >= MISREAD_AT ? TEXT.check.misread : differing ? TEXT.check.someDiffer(differing) : TEXT.check.allOk;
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

// Every sentence in the plan, worked out here. Gemini may reword them but never change a figure.
function planLines(plan: Plan, setup: SetupAnswers) {
  const t = TEXT.plan;
  const limit = plan.limit ? t.limitName(plan.limit.kind, plan.limit.nominal, plan.limit.units, plan.days) : null;
  const together = !plan.cuts.length
    ? null
    : plan.over > 0
      ? plan.cutsGetUnder ? t.cutsUnder(plan.cutsUnits) : t.cutsShort(plan.cutsUnits)
      : t.cutsTotal(plan.cutsUnits, plan.cutsInr);
  return {
    keepGoing: t.keepGoing(plan.projected, plan.projectedInr),
    limit: !limit ? null : plan.over > 0 ? t.overLine(plan.over, limit, plan.extraInr) : t.underLine(-plan.over, limit),
    target: plan.dailyTarget !== null ? t.target(plan.dailyTarget, plan.remaining) : null,
    tips: plan.cuts.map((cut) => t.tip[cut.kind](setup.acs, cut.units, cut.inr)),
    together,
  };
}

function PlanSection({ plan, setup, mode }: { plan: Plan; setup: SetupAnswers; mode: Mode }) {
  const t = TEXT.plan;
  const lines = planLines(plan, setup);
  const flat = [lines.keepGoing, lines.limit, lines.target, ...lines.tips, lines.together].filter((l): l is string => l !== null);
  const worded = useRephrased(flat);
  const say = (line: string | null) => (line === null ? null : worded[flat.indexOf(line)] ?? line);

  return (
    <section className="bi-section">
      <p className="ctag">{t.title[mode]}</p>
      <p className={plan.over > 0 ? "bi-headline over" : "bi-headline"}>{say(lines.keepGoing)}</p>
      {lines.limit && <p className="bi-limit">{say(lines.limit)}</p>}
      {lines.target && <p className="bi-target">{say(lines.target)}</p>}
      <p className="bi-sub">
        {plan.checkinDays >= 3 ? t.basisCheckins(plan.checkinDays) : t.basisBill}{" "}
        {plan.subsidy === "assumed" ? t.subsidyAssumed : plan.subsidy === "no" ? t.noSubsidy : ""}
      </p>

      <p className="bi-label">{LABELS.cuts[mode]}</p>
      {lines.tips.length ? (
        <>
          <ul className="bi-tips">
            {lines.tips.map((tip) => <li key={tip}>{say(tip)}</li>)}
          </ul>
          {lines.together && <p className={plan.cutsGetUnder ? "bi-together good" : "bi-together"}>{say(lines.together)}</p>}
        </>
      ) : (
        <p className="bi-sub">{t.noCuts}</p>
      )}
      <p className="bi-source">{t.estimateNote}</p>
    </section>
  );
}
