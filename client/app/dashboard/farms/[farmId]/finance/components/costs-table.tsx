"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CostEntry } from "@/types/finance";
import {
  COST_CATEGORY_LABEL,
  formatDate,
  formatMoney,
  paymentStatusBadge,
} from "@/utils/finance.utils";

interface Props {
  costs: CostEntry[];
  loading: boolean;
  onOpen: (c: CostEntry) => void;
}

const SOURCE_LABEL: Record<string, string> = {
  manual: "Manual",
  inventory_purchase: "Purchase",
  inventory_consumption: "Usage",
  inventory_write_off: "Write-off",
  sales_module: "Sales",
};

export function CostsTable({ costs, loading, onOpen }: Props) {
  if (loading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="mt-2 h-6 w-full" />
        <Skeleton className="mt-2 h-6 w-full" />
      </Card>
    );
  }

  if (costs.length === 0) {
    return (
      <Card className="py-12 text-center text-sm text-foreground-subtle">
        No cost entries found.
      </Card>
    );
  }

  return (
    <>
      {/* Desktop */}
      <Card className="hidden overflow-hidden md:block">
        <table className="w-full text-sm">
          <thead className="bg-background-subtle text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
            <tr>
              <th className="px-3 py-2.5">Date</th>
              <th className="px-3 py-2.5">Description</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Source</th>
              <th className="px-3 py-2.5 text-right">Amount</th>
              <th className="px-3 py-2.5 text-right">Outstanding</th>
              <th className="px-3 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {costs.map((c) => {
              const ps = paymentStatusBadge(c.paymentStatus);
              return (
                <tr
                  key={c.id}
                  onClick={() => onOpen(c)}
                  className={`cursor-pointer hover:bg-accent-subtle ${
                    c.voidedAt ? "opacity-60" : ""
                  }`}
                >
                  <td className="whitespace-nowrap px-3 py-2.5 text-foreground-muted">
                    {formatDate(c.entryDate)}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="truncate font-medium">{c.description}</p>
                    {c.counterparty && (
                      <p className="truncate text-xs text-foreground-subtle">
                        {c.counterparty}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {COST_CATEGORY_LABEL[c.category]}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge
                      variant="outline"
                      className="rounded-full bg-muted text-[10px] text-foreground-muted"
                    >
                      {SOURCE_LABEL[c.sourceType] ?? c.sourceType}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">
                    {formatMoney(c.totalAmount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground-muted">
                    {formatMoney(c.outstanding)}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant="outline" className={ps.className}>
                      {ps.label}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Mobile */}
      <div className="space-y-2 md:hidden">
        {costs.map((c) => {
          const ps = paymentStatusBadge(c.paymentStatus);
          return (
            <button
              key={c.id}
              onClick={() => onOpen(c)}
              className="w-full rounded-lg border border-border bg-card p-3 text-left active:bg-accent-subtle"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {c.description}
                  </p>
                  <p className="truncate text-xs text-foreground-subtle">
                    {COST_CATEGORY_LABEL[c.category]} ·{" "}
                    {formatDate(c.entryDate)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatMoney(c.totalAmount)}
                </p>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Badge variant="outline" className={ps.className}>
                  {ps.label}
                </Badge>
                {c.outstanding > 0 && (
                  <span className="text-[11px] text-foreground-subtle">
                    {formatMoney(c.outstanding)} outstanding
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
