"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BudgetVsActual } from "@/types/finance";
import {
  budgetStatusVisual,
  COST_CATEGORY_LABEL,
  formatMoney,
  formatPct,
} from "@/utils/finance.utils";

interface Props {
  data?: BudgetVsActual;
}

export function BudgetStrip({ data }: Props) {
  if (!data) return null;

  if (data.lines.length === 0) {
    return (
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-semibold">Budget</h2>
            <p className="text-xs text-foreground-subtle">
              No budget set for {data.period}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <h2 className="font-semibold">Budget · {data.period}</h2>
          <p className="text-xs text-foreground-subtle">
            Day {data.daysElapsed} of month ·{" "}
            {formatMoney(data.totals.spent)} of{" "}
            {formatMoney(data.totals.budget)}
          </p>
        </div>
        <p className="text-sm font-medium tabular-nums">
          {data.totals.budget > 0
            ? formatPct((data.totals.spent / data.totals.budget) * 100)
            : "—"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.lines.map((l) => {
          const v = budgetStatusVisual(l.status);
          return (
            <div
              key={l.category}
              className="rounded-md border border-border p-3"
            >
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-medium">
                  {COST_CATEGORY_LABEL[l.category]}
                </p>
                <Badge variant="outline" className={v.className}>
                  {v.label}
                </Badge>
              </div>
              <div className="mt-2 flex items-baseline justify-between text-xs">
                <span className="text-foreground-subtle">Spent</span>
                <span className="tabular-nums">
                  {formatMoney(l.spent)} / {formatMoney(l.budget)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-background-subtle">
                <div
                  className={`h-full rounded-full ${
                    l.status === "over"
                      ? "bg-danger"
                      : l.status === "watch"
                        ? "bg-warning"
                        : "bg-success"
                  }`}
                  style={{
                    width: `${Math.min(100, l.percentUsed ?? 0)}%`,
                  }}
                />
              </div>
              {l.projectedMonthEnd !== null && (
                <p className="mt-1 text-[10px] text-foreground-subtle">
                  Projected: {formatMoney(l.projectedMonthEnd)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {data.unbudgeted.length > 0 && (
        <p className="mt-3 text-xs text-foreground-subtle">
          Unbudgeted spend:{" "}
          {data.unbudgeted
            .slice(0, 3)
            .map(
              (u) =>
                `${COST_CATEGORY_LABEL[u.category]} ${formatMoney(u.spent)}`,
            )
            .join(" · ")}
        </p>
      )}
    </Card>
  );
}