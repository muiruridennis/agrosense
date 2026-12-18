// …/inventory/[itemId]/components/lots-table.tsx
//
// Batches in the order stock will actually be used (earliest expiry first),
// with the one that goes next marked. Expired batches with stock left are
// called out — they can't be consumed and need a write-off.
"use client";

import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { todayInFarmTz } from "@/lib/flock-records/dates";
import { lotView, sortLotsByUseOrder, type LotState } from "@/lib/inventory/insights";
import { cn } from "@/lib/utils";
import type { CurrentStock, StockLot } from "@/types/inventory";
import { formatDate, formatMoney, formatMoneyShort, formatQty } from "@/utils/inventory.utils";

import { DEFAULT_PAGE_SIZE, TablePagination } from "../../components/table-pagination";
import { LotSourceBadge, MetadataBadge } from "./metadata-badge";
import { MobileRow, TabEmpty, TabToolbar } from "./tab-toolbar";

interface Props {
  /** Every lot for the item, including used-up and expired ones. */
  lots: StockLot[];
  item: CurrentStock;
  loading: boolean;
}

type View = "usable" | "expired" | "depleted" | "all";

const VIEW_LABEL: Record<View, string> = {
  usable: "In use",
  expired: "Expired",
  depleted: "Used up",
  all: "All",
};

const inView = (state: LotState, view: View) =>
  view === "all"
    ? true
    : view === "usable"
      ? state === "available" || state === "expiring"
      : state === view;

export function LotsTable({ lots, item, loading }: Props) {
  const today = useMemo(() => todayInFarmTz(), []);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("usable");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const decorated = useMemo(
    () => sortLotsByUseOrder(lots, today).map((lot) => ({ lot, v: lotView(lot, today) })),
    [lots, today],
  );
  const counts = useMemo(() => {
    const c: Record<View, number> = { usable: 0, expired: 0, depleted: 0, all: decorated.length };
    for (const { v } of decorated) {
      if (v.state === "available" || v.state === "expiring") c.usable += 1;
      else if (v.state === "expired") c.expired += 1;
      else c.depleted += 1;
    }
    return c;
  }, [decorated]);

  // First time in: if nothing is usable but something has expired, show that.
  useEffect(() => {
    if (!loading && counts.usable === 0 && counts.expired > 0) setView("expired");
  }, [loading, counts.usable, counts.expired]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return decorated.filter(
      ({ lot, v }) =>
        inView(v.state, view) &&
        (!q ||
          (lot.batchNumber ?? "").toLowerCase().includes(q) ||
          (lot.supplierName ?? "").toLowerCase().includes(q) ||
          (lot.invoiceNumber ?? "").toLowerCase().includes(q)),
    );
  }, [decorated, view, search]);

  // The lot consumption will draw from next.
  const nextLotId = decorated.find(({ v }) => v.state === "available" || v.state === "expiring")?.lot.id;

  const totalRemaining = filtered.reduce((s, { lot }) => s + lot.quantityRemaining, 0);
  const totalValue = filtered.reduce(
    (s, { lot }) => s + (lot.remainingValue ?? lot.quantityRemaining * lot.costPerBaseUnit),
    0,
  );

  useEffect(() => setPage(1), [search, view, pageSize]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4">
      <TabToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search batch, supplier or invoice…">
        <p className="text-xs text-foreground-muted">
          <span className="font-semibold text-foreground">{formatQty(totalRemaining, item.unit)}</span> left ·{" "}
          {formatMoneyShort(totalValue)}
        </p>
      </TabToolbar>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter lots">
        {(Object.keys(VIEW_LABEL) as View[]).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              view === v
                ? "border-primary bg-selected text-selected-foreground"
                : "border-border text-foreground-muted hover:bg-background-subtle",
              v === "expired" && counts.expired > 0 && view !== v && "border-danger/30 text-danger",
            )}
          >
            {VIEW_LABEL[v]} <span className="tabular-nums opacity-70">{counts[v]}</span>
          </button>
        ))}
      </div>

      {view === "expired" && counts.expired > 0 && (
        <p className="rounded-md bg-danger-bg px-3 py-2 text-xs text-danger">
          Expired batches can&apos;t be used. Record an adjustment (expired) to write them off.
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
          title={decorated.length === 0 ? "No stock lots" : "No lots in this view"}
          hint={decorated.length === 0 ? "Record a purchase to create the first lot." : undefined}
        />
      )}

      {!loading && filtered.length > 0 && (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                  <tr>
                    <th className="px-3 py-2.5">Batch</th>
                    <th className="px-3 py-2.5">Received</th>
                    <th className="px-3 py-2.5">Expiry</th>
                    <th className="px-3 py-2.5 text-right">Remaining</th>
                    <th className="px-3 py-2.5 text-right">Unit cost</th>
                    <th className="px-3 py-2.5 text-right">Value left</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map(({ lot, v }) => (
                    <tr key={lot.id} className={cn("hover:bg-table-hover", v.state === "depleted" && "text-foreground-subtle")}>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{lot.batchNumber ?? "Unlabelled"}</span>
                          <LotSourceBadge source={lot.sourceType} />
                          {lot.id === nextLotId && <MetadataBadge tone="success" label="Used next" />}
                        </div>
                        {(lot.supplierName || lot.invoiceNumber) && (
                          <p className="mt-0.5 text-xs text-foreground-subtle">
                            {[lot.supplierName, lot.invoiceNumber && `Inv ${lot.invoiceNumber}`]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-foreground-muted">{formatDate(lot.receivedDate)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <ExpiryCell lot={lot} state={v.state} days={v.daysUntilExpiry} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <p className="font-semibold tabular-nums">{formatQty(lot.quantityRemaining, item.unit)}</p>
                        <Meter remaining={lot.quantityRemaining} received={lot.quantityReceived} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground-muted">
                        {formatMoney(lot.costPerBaseUnit)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground-muted">
                        {formatMoneyShort(lot.remainingValue ?? lot.quantityRemaining * lot.costPerBaseUnit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-2.5 md:hidden">
            {visible.map(({ lot, v }) => (
              <MobileRow key={lot.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">
                        {lot.batchNumber ? `Batch ${lot.batchNumber}` : "Unlabelled lot"}
                      </p>
                      <LotSourceBadge source={lot.sourceType} />
                      {lot.id === nextLotId && <MetadataBadge tone="success" label="Used next" />}
                    </div>
                    {lot.supplierName && (
                      <p className="mt-0.5 text-xs text-foreground-subtle">{lot.supplierName}</p>
                    )}
                    <p className="mt-1 text-xs text-foreground-subtle">
                      Received {formatDate(lot.receivedDate)}
                    </p>
                    <div className="mt-1 text-xs">
                      <ExpiryCell lot={lot} state={v.state} days={v.daysUntilExpiry} />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums">{formatQty(lot.quantityRemaining, item.unit)}</p>
                    <p className="text-[11px] text-foreground-subtle">of {formatQty(lot.quantityReceived, item.unit)}</p>
                  </div>
                </div>
              </MobileRow>
            ))}
          </div>

          <TablePagination
            total={filtered.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            noun="lots"
          />
        </>
      )}
    </div>
  );
}

function ExpiryCell({ lot, state, days }: { lot: StockLot; state: LotState; days: number | null }) {
  if (!lot.expiryDate) return <span className="text-foreground-subtle">No expiry</span>;
  const when =
    days === null
      ? ""
      : days < 0
        ? `expired ${Math.abs(days)}d ago`
        : days === 0
          ? "expires today"
          : `in ${days}d`;
  return (
    <span
      className={cn(
        state === "expired" && "font-medium text-danger",
        state === "expiring" && "font-medium text-warning",
        state !== "expired" && state !== "expiring" && "text-foreground-muted",
      )}
    >
      {formatDate(lot.expiryDate)}
      {when && <span className="ml-1.5 text-xs opacity-80">({when})</span>}
    </span>
  );
}

function Meter({ remaining, received }: { remaining: number; received: number }) {
  const pct = received > 0 ? Math.max(0, Math.min(100, (remaining / received) * 100)) : 0;
  return (
    <div
      className="ml-auto mt-1 h-1 w-20 overflow-hidden rounded-full bg-muted"
      role="img"
      aria-label={`${Math.round(pct)}% of this lot remains`}
    >
      <div className="h-full rounded-full bg-primary/60" style={{ width: `${pct}%` }} />
    </div>
  );
}