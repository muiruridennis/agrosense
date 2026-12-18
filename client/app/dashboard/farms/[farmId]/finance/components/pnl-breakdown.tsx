"use client";

import { Card } from "@/components/ui/card";
import { SummaryResponse } from "@/types/finance";
import {
  COST_CATEGORY_LABEL,
  formatMoney,
  formatPct,
  REVENUE_CATEGORY_LABEL,
} from "@/utils/finance.utils";

interface Props {
  summary?: SummaryResponse;
}

export function PnlBreakdown({ summary }: Props) {
  if (!summary) return null;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-semibold">Profit & loss</h2>
        <p className="text-xs text-foreground-subtle">
          Accrual basis · {summary.period.days} days
        </p>
      </div>

      {/* Summary line */}
      <div className="grid grid-cols-3 gap-3 border-y border-border py-3 text-sm">
        <Cell label="Revenue" value={formatMoney(summary.revenue.total)} />
        <Cell
          label="Costs"
          value={formatMoney(summary.costs.total)}
          muted
        />
        <Cell
          label="Operating profit"
          value={formatMoney(summary.operatingProfit)}
          emphasis
          negative={summary.operatingProfit < 0}
        />
      </div>

      {/* Two columns */}
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            Revenue
          </h3>
          {summary.revenue.byCategory.length === 0 ? (
            <p className="mt-3 text-sm text-foreground-subtle">
              No revenue in this period.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {summary.revenue.byCategory.map((r) => (
                <Line
                  key={r.category}
                  label={REVENUE_CATEGORY_LABEL[r.category]}
                  amount={r.amount}
                  percent={r.share}
                  tone="positive"
                />
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            Costs
          </h3>
          {summary.costs.byCategory.length === 0 ? (
            <p className="mt-3 text-sm text-foreground-subtle">
              No costs in this period.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {summary.costs.byCategory.map((c) => (
                <Line
                  key={c.category}
                  label={COST_CATEGORY_LABEL[c.category]}
                  amount={c.amount}
                  percent={c.share}
                  tone={c.isDirect ? "direct" : "overhead"}
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Direct vs overhead */}
      <div className="mt-5 grid grid-cols-2 gap-3 rounded-md bg-background-subtle p-3 text-xs">
        <div>
          <p className="text-foreground-subtle">Direct costs</p>
          <p className="mt-0.5 font-medium tabular-nums">
            {formatMoney(summary.costs.direct)}
          </p>
        </div>
        <div>
          <p className="text-foreground-subtle">Overhead</p>
          <p className="mt-0.5 font-medium tabular-nums">
            {formatMoney(summary.costs.overhead)}
          </p>
        </div>
      </div>

      {/* Footnotes */}
      <div className="mt-3 space-y-1 text-[11px] text-foreground-subtle">
        <p>
          Stock purchased this period: {formatMoney(summary.stockPurchased)} —
          not an expense yet (counted when used).
        </p>
      </div>
    </Card>
  );
}

function Cell({
  label,
  value,
  muted,
  emphasis,
  negative,
}: {
  label: string;
  value: string;
  muted?: boolean;
  emphasis?: boolean;
  negative?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-foreground-subtle">
        {label}
      </p>
      <p
        className={`mt-0.5 tabular-nums ${
          emphasis
            ? `font-semibold ${negative ? "text-danger" : "text-foreground"}`
            : muted
              ? "text-foreground-muted"
              : "font-medium text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Line({
  label,
  amount,
  percent,
  tone,
}: {
  label: string;
  amount: number;
  percent: number | null;
  tone: "positive" | "direct" | "overhead";
}) {
  const color =
    tone === "positive"
      ? "bg-success"
      : tone === "direct"
        ? "bg-chart-1"
        : "bg-chart-5";
  return (
    <li className="space-y-1">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-foreground">{label}</span>
        <span className="text-foreground-muted tabular-nums">
          {formatMoney(amount)}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-background-subtle">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(100, percent ?? 0)}%` }}
        />
      </div>
      {percent !== null && (
        <p className="text-[10px] text-foreground-subtle">
          {formatPct(percent)} of total
        </p>
      )}
    </li>
  );
}