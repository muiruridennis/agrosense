"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RevenueEntry } from "@/types/finance";
import {
  formatDate,
  formatMoney,
  paymentStatusBadge,
  REVENUE_CATEGORY_LABEL,
} from "@/utils/finance.utils";

interface Props {
  revenue: RevenueEntry[];
  loading: boolean;
  onOpen: (r: RevenueEntry) => void;
}

export function RevenueTable({ revenue, loading, onOpen }: Props) {
  if (loading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="mt-2 h-6 w-full" />
        <Skeleton className="mt-2 h-6 w-full" />
      </Card>
    );
  }

  if (revenue.length === 0) {
    return (
      <Card className="py-12 text-center text-sm text-foreground-subtle">
        No revenue entries found.
      </Card>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-background-subtle text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
              <tr>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Description</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-3 py-2.5 text-right">Outstanding</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {revenue.map((r) => {
                const ps = paymentStatusBadge(r.paymentStatus);
                return (
                  <tr
                    key={r.id}
                    onClick={() => onOpen(r)}
                    className={`cursor-pointer hover:bg-accent-subtle ${
                      r.voidedAt ? "opacity-60" : ""
                    }`}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 text-foreground-muted">
                      {formatDate(r.entryDate)}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="truncate font-medium">{r.description}</p>
                      {r.counterparty && (
                        <p className="truncate text-xs text-foreground-subtle">
                          {r.counterparty}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {REVENUE_CATEGORY_LABEL[r.category]}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-success">
                      {formatMoney(r.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground-muted">
                      {formatMoney(r.outstanding)}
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
        </div>
      </Card>

      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {revenue.map((r) => {
          const ps = paymentStatusBadge(r.paymentStatus);
          return (
            <button
              key={r.id}
              onClick={() => onOpen(r)}
              className="w-full rounded-lg border border-border bg-card p-3 text-left active:bg-accent-subtle"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.description}</p>
                  <p className="truncate text-xs text-foreground-subtle">
                    {REVENUE_CATEGORY_LABEL[r.category]} ·{" "}
                    {formatDate(r.entryDate)}
                  </p>
                  {r.counterparty && (
                    <p className="truncate text-xs text-foreground-subtle">
                      {r.counterparty}
                    </p>
                  )}
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-success">
                  {formatMoney(r.totalAmount)}
                </p>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Badge variant="outline" className={ps.className}>
                  {ps.label}
                </Badge>
                {r.outstanding > 0 && (
                  <span className="text-[11px] text-foreground-subtle">
                    {formatMoney(r.outstanding)} outstanding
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