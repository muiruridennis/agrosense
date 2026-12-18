// …/inventory/[itemId]/components/purchases-table.tsx
//
// Deliveries. Voiding is for managers and owners, and only possible while the
// delivery is untouched — the API refuses once any of it has been used, so
// that is checked up front against the delivery's batch.
"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, MoreHorizontal, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useVoidPurchase } from "@/lib/hooks/useInventory";
import type { InventoryAccess } from "@/lib/inventory/access";
import { purchaseVoidability } from "@/lib/inventory/insights";
import type { CurrentStock, StockLot, StockPurchase } from "@/types/inventory";
import { formatDate, formatMoney, formatMoneyShort, UNIT_SHORT } from "@/utils/inventory.utils";

import { PurchaseDetailDialog } from "../../components/purchase-detail-dialog";
import { DEFAULT_PAGE_SIZE, TablePagination } from "../../components/table-pagination";
import { VoidDialog } from "../../components/void-dialog";
import { MetadataBadge } from "./metadata-badge";
import { MobileRow, TabEmpty, TabToolbar } from "./tab-toolbar";

interface Props {
  purchases: StockPurchase[];
  /** All of the item's lots, to tell whether a delivery has been touched. */
  lots: StockLot[];
  item: CurrentStock;
  farmId: string;
  loading: boolean;
  access: InventoryAccess;
}

export function PurchasesTable({ purchases, lots, item, farmId, loading, access }: Props) {
  const [search, setSearch] = useState("");
  const [showVoided, setShowVoided] = useState(false);
  const [voidTarget, setVoidTarget] = useState<StockPurchase | null>(null);
  const [detailTarget, setDetailTarget] = useState<StockPurchase | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const voidMutation = useVoidPurchase(farmId);
  const unitLabel = item.purchaseUnit ? UNIT_SHORT[item.purchaseUnit] : UNIT_SHORT[item.unit];

  const voidedCount = useMemo(() => purchases.filter((p) => p.voidedAt).length, [purchases]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases
      .filter((p) => showVoided || !p.voidedAt)
      .filter(
        (p) =>
          !q ||
          p.supplierName.toLowerCase().includes(q) ||
          (p.batchNumber ?? "").toLowerCase().includes(q) ||
          (p.invoiceNumber ?? "").toLowerCase().includes(q),
      );
  }, [purchases, search, showVoided]);

  const totalSpend = filtered.filter((p) => !p.voidedAt).reduce((s, p) => s + p.totalCost, 0);

  useEffect(() => setPage(1), [search, showVoided, pageSize]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const actions = (p: StockPurchase) => (
    <RowActions
      purchase={p}
      canManage={access.canManage}
      voidability={purchaseVoidability(p, lots)}
      onView={() => setDetailTarget(p)}
      onVoid={() => setVoidTarget(p)}
    />
  );

  return (
    <div className="space-y-4">
      <TabToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search supplier, batch or invoice…">
        <p className="text-xs text-foreground-muted">
          Total spend: <span className="font-semibold text-foreground">{formatMoneyShort(totalSpend)}</span>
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

      {loading && (
        <Card className="p-4">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="mt-2 h-6 w-full" />
        </Card>
      )}

      {!loading && filtered.length === 0 && (
        <TabEmpty title="No purchases yet" hint="Record a purchase to see it here." />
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
                    <th className="px-3 py-2.5 text-right">Unit cost</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                    <th className="px-3 py-2.5">Supplier</th>
                    <th className="px-3 py-2.5">Batch</th>
                    <th className="w-10 px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map((p) => (
                    <tr key={p.id} className={p.voidedAt ? "bg-background-subtle/60 text-foreground-subtle" : "hover:bg-table-hover"}>
                      <td className="whitespace-nowrap px-3 py-2.5">{formatDate(p.purchaseDate)}</td>
                      <td className={`whitespace-nowrap px-3 py-2.5 text-right tabular-nums ${p.voidedAt ? "line-through" : ""}`}>
                        {p.quantity} {unitLabel}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{formatMoney(p.costPerUnit)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">{formatMoney(p.totalCost)}</td>
                      <td className="px-3 py-2.5">
                        <span className="truncate">{p.supplierName}</span>
                        {p.voidedAt && <span className="ml-2"><MetadataBadge tone="danger" label="Voided" /></span>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-foreground-subtle">{p.batchNumber ?? "—"}</td>
                      <td className="px-3 py-2.5 text-right">{actions(p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-2.5 md:hidden">
            {visible.map((p) => (
              <MobileRow key={p.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold tabular-nums">
                      {p.quantity} × {formatMoney(p.costPerUnit)}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground-muted">
                      {p.supplierName}
                      {p.voidedAt && <MetadataBadge tone="danger" label="Voided" />}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-subtle">
                      {formatDate(p.purchaseDate)}
                      {p.batchNumber ? ` · ${p.batchNumber}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums">{formatMoney(p.totalCost)}</p>
                    {actions(p)}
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
            noun="purchases"
          />
        </>
      )}

      <VoidDialog
        open={!!voidTarget}
        onOpenChange={(o) => !o && setVoidTarget(null)}
        title="Void purchase"
        description={
          voidTarget
            ? `This removes ${voidTarget.quantity} × ${formatMoney(voidTarget.costPerUnit)} from ${voidTarget.supplierName} and its batch from stock, and cancels the payable in Finance.`
            : ""
        }
        isPending={voidMutation.isPending}
        onConfirm={(reason) => {
          if (!voidTarget) return;
          voidMutation.mutate(
            { purchaseId: voidTarget.id, data: { reason } },
            { onSuccess: () => setVoidTarget(null) },
          );
        }}
      />

      <PurchaseDetailDialog
        purchase={detailTarget}
        item={item}
        onOpenChange={(o) => !o && setDetailTarget(null)}
        canVoid={access.canManage && detailTarget ? purchaseVoidability(detailTarget, lots).canVoid : false}
        voidBlockedReason={
          detailTarget && access.canManage ? purchaseVoidability(detailTarget, lots).reason : undefined
        }
        onVoid={() => {
          setVoidTarget(detailTarget);
          setDetailTarget(null);
        }}
      />
    </div>
  );
}

function RowActions({
  purchase,
  canManage,
  voidability,
  onView,
  onVoid,
}: {
  purchase: StockPurchase;
  canManage: boolean;
  voidability: { canVoid: boolean; reason?: string };
  onView: () => void;
  onVoid: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Purchase actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem onSelect={onView}>
          <Eye className="mr-2 size-4" />
          View details
        </DropdownMenuItem>
        {canManage && !purchase.voidedAt && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onVoid}
              disabled={!voidability.canVoid}
              className="text-danger focus:text-danger"
            >
              <XCircle className="mr-2 size-4" />
              Void purchase
            </DropdownMenuItem>
            {!voidability.canVoid && voidability.reason && (
              <p className="px-2 pb-1.5 text-[11px] leading-snug text-foreground-subtle">{voidability.reason}</p>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}