"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatDate,
  formatMoney,
  UNIT_SHORT,
} from "@/utils/inventory.utils";
import { CurrentStock, StockAdjustment } from "@/types/inventory";
import { TabToolbar, TabEmpty, MobileRow } from "./tab-toolbar";
import { AdjustmentReasonBadge, MetadataBadge } from "./metadata-badge";
import { TablePagination, DEFAULT_PAGE_SIZE } from "../../components/table-pagination";

interface Props {
  adjustments: StockAdjustment[];
  item: CurrentStock;
  loading: boolean;
}

export function AdjustmentsTable({ adjustments, item, loading }: Props) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return adjustments.filter((a) => {
      if (!q) return true;
      return (
        a.description.toLowerCase().includes(q) ||
        a.reason.toLowerCase().includes(q)
      );
    });
  }, [adjustments, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleItems = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  return (
    <div className="space-y-4">
      <TabToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search description or reason..."
      />

      {loading && (
        <Card className="p-4">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="mt-2 h-6 w-full" />
        </Card>
      )}

      {!loading && filtered.length === 0 && (
        <TabEmpty
          title="No adjustments recorded"
          hint="Spoilage, losses and recounts will show here."
        />
      )}

      {!loading && filtered.length > 0 && (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-background-subtle text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Reason</th>
                    <th className="px-3 py-2.5 text-right">Change</th>
                    <th className="px-3 py-2.5 text-right">Cost</th>
                    <th className="px-3 py-2.5">Description</th>
                    <th className="px-3 py-2.5">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleItems.map((a) => {
                    const positive = a.quantityChange > 0;
                    return (
                      <tr key={a.id} className="hover:bg-accent-subtle">
                        <td className="whitespace-nowrap px-3 py-2.5 text-foreground-muted">
                          {formatDate(a.adjustmentDate)}
                        </td>
                        <td className="px-3 py-2.5">
                          <AdjustmentReasonBadge reason={a.reason} />
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums ${
                            positive ? "text-success" : "text-danger"
                          }`}
                        >
                          {positive ? "+" : ""}
                          {a.quantityChange} {UNIT_SHORT[item.unit]}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground-muted">
                          {formatMoney(a.totalCost)}
                        </td>
                        <td className="px-3 py-2.5 text-foreground-muted">
                          <span className="line-clamp-1">
                            {a.description}
                          </span>
                          <WriteOffState adjustment={a} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-foreground-subtle">
                          {a.recordedByActor?.name ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-2.5 md:hidden">
            {visibleItems.map((a) => {
              const positive = a.quantityChange > 0;
              return (
                <MobileRow key={a.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <AdjustmentReasonBadge reason={a.reason} />
                        <p
                          className={`text-sm font-semibold tabular-nums ${
                            positive ? "text-success" : "text-danger"
                          }`}
                        >
                          {positive ? "+" : ""}
                          {a.quantityChange} {UNIT_SHORT[item.unit]}
                        </p>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-foreground-muted">
                        {a.description}
                      </p>
                      <p className="mt-0.5 text-xs text-foreground-subtle">
                        {formatDate(a.adjustmentDate)}
                        {a.recordedByActor?.name ? ` · ${a.recordedByActor.name}` : ""}
                      </p>
                      <WriteOffState adjustment={a} />
                    </div>
                    <p className="shrink-0 text-xs tabular-nums text-foreground-muted">
                      {formatMoney(a.totalCost)}
                    </p>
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
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
            noun="adjustments"
          />
        </>
      )}
    </div>
  );
}

/**
 * Only stock REMOVED has a cost (a write-off). Finance books it when it
 * acknowledges the adjustment; until then it is replayed in the background.
 */
function WriteOffState({ adjustment }: { adjustment: StockAdjustment }) {
  if (adjustment.quantityChange >= 0 || adjustment.totalCost <= 0) return null;
  return (
    <div className="mt-1">
      {adjustment.financePostedAt ? (
        <MetadataBadge tone="success" label="Loss booked" />
      ) : (
        <MetadataBadge tone="warning" label="Awaiting Finance" />
      )}
    </div>
  );
}