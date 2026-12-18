"use client";

import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CostEntry,
  PaymentStatus,
  RevenueEntry,
} from "@/types/finance";
import {
  COST_CATEGORY_LABEL,
  formatDate,
  formatMoney,
  paymentStatusBadge,
  REVENUE_CATEGORY_LABEL,
} from "@/utils/finance.utils";

interface Props {
  costs: CostEntry[];
  revenue: RevenueEntry[];
}

type Row =
  | { kind: "cost"; entry: CostEntry }
  | { kind: "revenue"; entry: RevenueEntry };

export function RecentTransactions({ costs, revenue }: Props) {
  const rows: Row[] = useMemo(() => {
    const merged: Row[] = [
      ...costs.map((e) => ({ kind: "cost" as const, entry: e })),
      ...revenue.map((e) => ({ kind: "revenue" as const, entry: e })),
    ];
    return merged
      .sort(
        (a, b) =>
          new Date(b.entry.entryDate).getTime() -
          new Date(a.entry.entryDate).getTime(),
      )
      .slice(0, 12);
  }, [costs, revenue]);

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-semibold">Recent transactions</h2>
        <p className="text-xs text-foreground-subtle">
          Latest costs and sales
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-foreground-subtle">
          No transactions yet.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {rows.map((r) => {
            const isCost = r.kind === "cost";
            const e = r.entry;
            const category = isCost
              ? COST_CATEGORY_LABEL[(e as CostEntry).category]
              : REVENUE_CATEGORY_LABEL[(e as RevenueEntry).category];
            const ps = paymentStatusBadge(e.paymentStatus);
            return (
              <div
                key={e.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium">
                      {e.description}
                    </p>
                    {e.sourceType !== "manual" && (
                      <Badge
                        variant="outline"
                        className="bg-muted text-foreground-muted text-[10px]"
                      >
                        Auto
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-foreground-subtle">
                    {category} · {formatDate(e.entryDate)}
                    {e.counterparty ? ` · ${e.counterparty}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={`text-sm font-semibold tabular-nums ${
                      isCost ? "text-danger" : "text-success"
                    }`}
                  >
                    {isCost ? "−" : "+"}
                    {formatMoney(e.totalAmount)}
                  </p>
                  <Badge variant="outline" className={ps.className}>
                    {ps.label}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}