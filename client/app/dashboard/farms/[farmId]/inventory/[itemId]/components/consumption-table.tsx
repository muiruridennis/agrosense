// …/inventory/[itemId]/components/consumption-table.tsx
//
// The usage ledger: where this item went, what it cost, and whether Finance
// has booked that cost. Daily-record deductions link back to the record and
// can't be voided from here — they belong to the record.
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, MoreHorizontal, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useVoidConsumption } from "@/lib/hooks/useInventory";
import type { InventoryAccess } from "@/lib/inventory/access";
import { useFlockLabels } from "@/lib/inventory/flock-label";
import {
  FINANCE_STATE_LABEL,
  consumptionFinanceState,
  consumptionSourceHref,
  isSystemSource,
  type FinanceState,
} from "@/lib/inventory/insights";
import type { CurrentStock, StockConsumption } from "@/types/inventory";
import {
  formatDate,
  formatMoney,
  formatMoneyShort,
  formatQty,
} from "@/utils/inventory.utils";

import {
  DEFAULT_PAGE_SIZE,
  TablePagination,
} from "../../components/table-pagination";
import { VoidDialog } from "../../components/void-dialog";
import { ConsumptionSourceBadge, MetadataBadge } from "./metadata-badge";
import { MobileRow, TabEmpty, TabToolbar } from "./tab-toolbar";

interface Props {
  consumptions: StockConsumption[];
  item: CurrentStock;
  farmId: string;
  loading: boolean;
  access: InventoryAccess;
  /** How many rows were requested; reaching it means older usage isn't loaded. */
  limit: number;
}

const FINANCE_TONE: Record<FinanceState, "neutral" | "success" | "warning"> = {
  "not-applicable": "neutral",
  pending: "warning",
  posted: "success",
  "reversal-pending": "warning",
  reversed: "neutral",
};

export function ConsumptionTable({
  consumptions,
  item,
  farmId,
  loading,
  access,
  limit,
}: Props) {
  const [search, setSearch] = useState("");
  const [showVoided, setShowVoided] = useState(false);
  const [voidTarget, setVoidTarget] = useState<StockConsumption | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const { labels: flockLabels } = useFlockLabels(farmId);
  const voidMutation = useVoidConsumption(farmId);

  const voidedCount = useMemo(
    () => consumptions.filter((c) => c.voidedAt).length,
    [consumptions],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consumptions
      .filter((c) => showVoided || !c.voidedAt)
      .filter((c) => {
        if (!q) return true;
        const flock = c.flockId ? (flockLabels.get(c.flockId) ?? "") : "";
        return (
          (c.consumptionReason ?? "").toLowerCase().includes(q) ||
          c.sourceType.toLowerCase().includes(q) ||
          flock.toLowerCase().includes(q)
        );
      });
  }, [consumptions, search, showVoided, flockLabels]);

  // Totals count live usage only — voided rows were reversed.
  const live = useMemo(() => filtered.filter((c) => !c.voidedAt), [filtered]);
  const totalUsed = live.reduce((s, c) => s + c.quantity, 0);
  const totalCost = live.reduce((s, c) => s + c.totalCost, 0);

  useEffect(() => setPage(1), [search, showVoided, pageSize]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );
  const truncated = consumptions.length >= limit;

  const actionsFor = (c: StockConsumption) => (
    <RowActions
      consumption={c}
      href={consumptionSourceHref(c, farmId)}
      canVoid={access.canManage}
      onVoid={() => setVoidTarget(c)}
    />
  );

  return (
    <div className="space-y-4">
      <TabToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search flock, reason or source…"
      >
        <p className="text-xs text-foreground-muted">
          Total used:{" "}
          <span className="font-semibold text-foreground">
            {formatQty(totalUsed, item.unit)}
          </span>{" "}
          · {formatMoneyShort(totalCost)}
        </p>
        {voidedCount > 0 && (
          <label className="flex items-center gap-1.5 text-xs text-foreground-muted">
            <input
              type="checkbox"
              checked={showVoided}
              onChange={(e) => setShowVoided(e.target.checked)}
              className="size-4 accent-primary"
            />
            Show voided ({voidedCount})
          </label>
        )}
      </TabToolbar>

      {truncated && (
        <p className="rounded-md bg-warning-bg px-3 py-2 text-xs text-warning">
          Showing the latest {limit} records. Older usage isn&apos;t included in
          the totals above.
        </p>
      )}

      {loading && (
        <Card className="p-4">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="mt-2 h-6 w-full" />
        </Card>
      )}

      {!loading && filtered.length === 0 && (
        <TabEmpty
          title="No usage recorded"
          hint="Usage appears here when you record it, or when a daily flock record that uses this item is approved."
        />
      )}

      {!loading && filtered.length > 0 && (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Cost</th>
                    <th className="px-3 py-2.5">Flock</th>
                    <th className="px-3 py-2.5">Source</th>
                    <th className="px-3 py-2.5">Finance</th>
                    <th className="w-10 px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map((c) => {
                    const fin = consumptionFinanceState(c);
                    return (
                      <tr
                        key={c.id}
                        className={
                          c.voidedAt
                            ? "bg-background-subtle/60 text-foreground-subtle"
                            : "hover:bg-table-hover"
                        }
                      >
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {formatDate(c.consumptionDate)}
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums ${c.voidedAt ? "line-through" : ""}`}
                        >
                          {formatQty(c.quantity, item.unit)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                          {formatMoney(c.totalCost)}
                        </td>
                        <td className="px-3 py-2.5">
                          {c.flockId ? (
                            (flockLabels.get(c.flockId) ?? "Flock")
                          ) : (
                            <span className="text-foreground-subtle">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <ConsumptionSourceBadge source={c.sourceType} />
                            {c.voidedAt && (
                              <MetadataBadge tone="danger" label="Voided" />
                            )}
                          </div>
                          {c.consumptionReason && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-foreground-subtle">
                              {c.consumptionReason}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {fin !== "not-applicable" && (
                            <MetadataBadge
                              tone={FINANCE_TONE[fin]}
                              label={FINANCE_STATE_LABEL[fin]}
                            />
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {!c.voidedAt && actionsFor(c)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-2.5 md:hidden">
            {visible.map((c) => {
              const fin = consumptionFinanceState(c);
              return (
                <MobileRow key={c.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-semibold tabular-nums ${c.voidedAt ? "line-through" : ""}`}
                        >
                          {formatQty(c.quantity, item.unit)}
                        </p>
                        <ConsumptionSourceBadge source={c.sourceType} />
                        {c.voidedAt && (
                          <MetadataBadge tone="danger" label="Voided" />
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-foreground-muted">
                        {c.flockId
                          ? (flockLabels.get(c.flockId) ?? "Flock")
                          : "No flock"}
                        {c.consumptionReason ? ` · ${c.consumptionReason}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-foreground-subtle">
                        {formatDate(c.consumptionDate)}
                      </p>
                      {fin !== "not-applicable" && (
                        <div className="mt-1.5">
                          <MetadataBadge
                            tone={FINANCE_TONE[fin]}
                            label={FINANCE_STATE_LABEL[fin]}
                          />
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm tabular-nums text-foreground-muted">
                        {formatMoney(c.totalCost)}
                      </p>
                      {!c.voidedAt && actionsFor(c)}
                    </div>
                  </div>
                </MobileRow>
              );
            })}
          </div>

          <TablePagination
            total={filtered.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            noun="records"
          />
        </>
      )}

      <VoidDialog
        open={!!voidTarget}
        onOpenChange={(o) => !o && setVoidTarget(null)}
        title="Void usage record"
        description={
          voidTarget
            ? `This returns ${formatQty(voidTarget.quantity, item.unit)} to the batches it was taken from and reverses its cost in Finance.`
            : ""
        }
        isPending={voidMutation.isPending}
        onConfirm={(reason) => {
          if (!voidTarget) return;
          voidMutation.mutate(
            { consumptionId: voidTarget.id, data: { reason } },
            { onSuccess: () => setVoidTarget(null) },
          );
        }}
      />
    </div>
  );
}

function RowActions({
  consumption,
  href,
  canVoid,
  onVoid,
}: {
  consumption: StockConsumption;
  href: string | null;
  canVoid: boolean;
  onVoid: () => void;
}) {
  const system = isSystemSource(consumption.sourceType);
  // Nothing to offer: a system deduction with no record page, or a worker.
  if ((system && !href) || (!system && !canVoid)) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Usage actions"
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {system ? (
          <DropdownMenuItem asChild>
            <Link href={href as string}>
              <ExternalLink className="mr-2 size-4" />
              Open the daily record
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            onSelect={onVoid}
            className="text-danger focus:text-danger"
          >
            <XCircle className="mr-2 size-4" />
            Void usage
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
