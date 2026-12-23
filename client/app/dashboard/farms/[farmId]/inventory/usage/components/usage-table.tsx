// …/inventory/usage/components/usage-table.tsx
//
// One page of usage rows (server-paged). Read-only: voiding or fixing usage
// happens on the item (manual usage) or on the daily record that caused it.
"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FINANCE_STATE_LABEL,
  consumptionFinanceState,
  consumptionSourceHref,
  type FinanceState,
} from "@/lib/inventory/insights";
import { cn } from "@/lib/utils";
import type { StockConsumption } from "@/types/inventory";
import { formatDate, formatMoney, formatQty } from "@/utils/inventory.utils";

import { MobileRow, TabEmpty } from "../../[itemId]/components/tab-toolbar";
import {
  ConsumptionSourceBadge,
  MetadataBadge,
} from "../../[itemId]/components/metadata-badge";
import { TablePagination } from "../../components/table-pagination";

interface Props {
  rows: StockConsumption[];
  loading: boolean;
  farmId: string;
  items: ReadonlyMap<string, { name: string; unit: string }>;
  flockLabels: ReadonlyMap<string, string>;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

const FINANCE_TONE: Record<FinanceState, "neutral" | "success" | "warning"> = {
  "not-applicable": "neutral",
  pending: "warning",
  posted: "success",
  "reversal-pending": "warning",
  reversed: "neutral",
};

export function UsageTable(props: Props) {
  const { rows, loading, farmId, items, flockLabels } = props;

  if (loading && rows.length === 0) {
    return (
      <Card className="space-y-2 p-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </Card>
    );
  }
  if (rows.length === 0) {
    return (
      <TabEmpty
        title="No usage in this view"
        hint="Try a wider date range, or clear the filters."
      />
    );
  }

  const itemName = (id: string) => items.get(id)?.name ?? "Unknown item";
  const unit = (id: string) => items.get(id)?.unit ?? "";
  const flock = (id: string | null) =>
    id ? (flockLabels.get(id) ?? "Flock") : "General use";

  return (
    <div className="space-y-4">
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
              <tr>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Cost</th>
                <th className="px-3 py-2.5">Flock</th>
                <th className="px-3 py-2.5">Source</th>
                <th className="px-3 py-2.5">Finance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => {
                const fin = consumptionFinanceState(r);
                const href = consumptionSourceHref(r, farmId);
                const voided = !!r.voidedAt;
                return (
                  <tr
                    key={r.id}
                    className={cn(
                      voided
                        ? "bg-background-subtle/60 text-foreground-subtle"
                        : "hover:bg-table-hover",
                    )}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {formatDate(r.consumptionDate)}
                    </td>
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/dashboard/farms/${farmId}/inventory/${r.itemId}`}
                        className="font-medium hover:underline"
                      >
                        {itemName(r.itemId)}
                      </Link>
                    </td>
                    <td
                      className={cn(
                        "whitespace-nowrap px-3 py-2.5 text-right tabular-nums",
                        voided && "line-through",
                      )}
                    >
                      {formatQty(r.quantity, unit(r.itemId))}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                      {formatMoney(r.totalCost)}
                    </td>
                    <td className="px-3 py-2.5">{flock(r.flockId)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ConsumptionSourceBadge source={r.sourceType} />
                        {voided && (
                          <MetadataBadge tone="danger" label="Voided" />
                        )}
                        {href && !voided && (
                          <Link
                            href={href}
                            aria-label="Open the daily record"
                            className="text-foreground-subtle hover:text-foreground"
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {fin !== "not-applicable" && (
                        <MetadataBadge
                          tone={FINANCE_TONE[fin]}
                          label={FINANCE_STATE_LABEL[fin]}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="space-y-2.5 md:hidden">
        {rows.map((r) => {
          const fin = consumptionFinanceState(r);
          const voided = !!r.voidedAt;
          return (
            <MobileRow key={r.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/dashboard/farms/${farmId}/inventory/${r.itemId}`}
                    className="text-sm font-semibold hover:underline"
                  >
                    {itemName(r.itemId)}
                  </Link>
                  <p
                    className={cn(
                      "mt-0.5 text-sm tabular-nums",
                      voided && "line-through",
                    )}
                  >
                    {formatQty(r.quantity, unit(r.itemId))}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-foreground-muted">
                    {flock(r.flockId)} · {formatDate(r.consumptionDate)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <ConsumptionSourceBadge source={r.sourceType} />
                    {voided && <MetadataBadge tone="danger" label="Voided" />}
                    {fin !== "not-applicable" && (
                      <MetadataBadge
                        tone={FINANCE_TONE[fin]}
                        label={FINANCE_STATE_LABEL[fin]}
                      />
                    )}
                  </div>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatMoney(r.totalCost)}
                </p>
              </div>
            </MobileRow>
          );
        })}
      </div>

      <TablePagination
        total={props.total}
        page={props.page}
        pageSize={props.pageSize}
        onPageChange={props.onPageChange}
        onPageSizeChange={props.onPageSizeChange}
        noun="records"
      />
    </div>
  );
}
