// app/dashboard/farms/[farmId]/inventory/page.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, PackagePlus, Plus, RefreshCw, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCurrentStock,
  useInventoryAlerts,
  useInventorySummary,
  useStockItems,
} from "@/lib/hooks/useInventory";
import { useScope } from "@/lib/hooks/useScope";
import { useInventoryAccess } from "@/lib/inventory/access";
import { buildAttention, countActiveAlerts } from "@/lib/inventory/insights";
import type { StatusFilter } from "@/lib/inventory/list";
import { StockStatus, type CurrentStock } from "@/types/inventory";

import { AttentionPanel } from "./components/attention-panel";
import { CreateItemDialog } from "./components/create-item-dialog";
import { EmptyState } from "./components/empty-state";
import { InventoryKpis, type KpiKey } from "./components/inventory-kpis";
import { ItemTable } from "./components/item-table";
import { RecordAdjustmentDialog } from "./components/record-adjustment-dialog";
import { RecordConsumptionDialog } from "./components/record-consumption-dialog";
import { RecordPurchaseDialog } from "./components/record-purchase-dialog";

type DialogState =
  | { kind: "purchase"; itemId?: string; quantity?: number }
  | { kind: "usage"; itemId?: string }
  | { kind: "adjustment"; itemId?: string }
  | null;

const scrollToId = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export default function InventoryPage() {
  const router = useRouter();
  const { farmId } = useScope();
  const access = useInventoryAccess();

  const [createItemOpen, setCreateItemOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [showInactive, setShowInactive] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const id = farmId ?? "";
  const summaryQuery = useInventorySummary(id);
  const currentQuery = useCurrentStock(id);
  const itemsQuery = useStockItems(id, undefined, showInactive);
  const alertsQuery = useInventoryAlerts(id);

  const activeItems = useMemo(() => currentQuery.data ?? [], [currentQuery.data]);
  const itemsById = useMemo(
    () => new Map(activeItems.map((i) => [i.itemId, i])),
    [activeItems],
  );

  // Inactive items can't hold stock (the API refuses to deactivate one that
  // does), so they appear as zero-stock rows alongside the live ones.
  const listItems = useMemo<CurrentStock[]>(() => {
    if (!showInactive) return activeItems;
    const inactive = (itemsQuery.data ?? [])
      .filter((i) => !i.isActive)
      .map<CurrentStock>((i) => ({
        id: null,
        farmId: i.farmId,
        itemId: i.id,
        itemName: i.name,
        category: i.category,
        unit: i.unit,
        purchaseUnit: i.purchaseUnit,
        unitsPerPurchaseUnit: i.unitsPerPurchaseUnit,
        quantityOnHand: 0,
        quantityInPurchaseUnits: 0,
        stockValue: 0,
        lastUpdated: null,
        daysSupply: null,
        estimatedRunoutDate: null,
        status: StockStatus.UNKNOWN,
        nearestExpiryDate: null,
        nearestExpiryBatchNumber: null,
        avgDailyConsumption: null,
        avgDailyConsumption30Days: null,
        minStockLevel: i.minStockLevel,
        optimalStockDays: i.optimalStockDays,
        leadTimeDays: i.leadTimeDays,
        isActive: false,
      }));
    return [...activeItems, ...inactive];
  }, [activeItems, itemsQuery.data, showInactive]);

  const alerts = useMemo(() => alertsQuery.data ?? [], [alertsQuery.data]);
  const summary = summaryQuery.data;
  const attention = useMemo(
    () => buildAttention(activeItems, alerts, summary),
    [activeItems, alerts, summary],
  );

  if (!farmId) return <EmptyState />;

  const isLoading = summaryQuery.isLoading || currentQuery.isLoading || alertsQuery.isLoading;
  const refetchAll = () => {
    summaryQuery.refetch();
    currentQuery.refetch();
    itemsQuery.refetch();
    alertsQuery.refetch();
  };

  const onKpi = (key: KpiKey) => {
    if (key === "reorder") {
      setStatusFilter("attention");
      scrollToId("stock-list");
    } else {
      scrollToId("needs-attention");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <PackagePlus className="size-6 text-primary-text" />
            Inventory
          </h1>
          <p className="text-sm text-foreground-muted">
            Know what you have, what you&apos;ve used, and what needs restocking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={refetchAll} disabled={isLoading}>
            <RefreshCw className="mr-1.5 size-4" />
            Refresh
          </Button>
          {access.canRecordUsage && (
            <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "usage" })}>
              <FlaskConical className="mr-1.5 size-4" />
              Record usage
            </Button>
          )}
          {access.canManage && (
            <>
              <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "purchase" })}>
                <ShoppingCart className="mr-1.5 size-4" />
                Record purchase
              </Button>
              <Button size="sm" onClick={() => setCreateItemOpen(true)}>
                <Plus className="mr-1.5 size-4" />
                Add item
              </Button>
            </>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-3 h-8 w-20" />
            </Card>
          ))}
        </div>
      ) : (
        <InventoryKpis
          summary={summary}
          activeAlerts={countActiveAlerts(alerts)}
          onSelect={onKpi}
        />
      )}

      {!isLoading && attention.length > 0 && (
        <AttentionPanel
          rows={attention}
          itemsById={itemsById}
          farmId={farmId}
          access={access}
          onRecordPurchase={(itemId, quantity) => setDialog({ kind: "purchase", itemId, quantity })}
          onWriteOff={(itemId) => setDialog({ kind: "adjustment", itemId })}
        />
      )}

      <section id="stock-list" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold">Stock items</h2>
        {isLoading ? (
          <Card className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ) : (
          <ItemTable
            items={listItems}
            access={access}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            showInactive={showInactive}
            onShowInactiveChange={setShowInactive}
            onOpen={(item) => router.push(`/dashboard/farms/${farmId}/inventory/${item.itemId}`)}
            onCreate={() => setCreateItemOpen(true)}
            onRecordPurchase={(item) => setDialog({ kind: "purchase", itemId: item.itemId })}
            onRecordUsage={(item) => setDialog({ kind: "usage", itemId: item.itemId })}
            onRecordAdjustment={(item) => setDialog({ kind: "adjustment", itemId: item.itemId })}
          />
        )}
      </section>

      {/* Dialogs — mounted once; the page decides which item they open on. */}
      <CreateItemDialog open={createItemOpen} onOpenChange={setCreateItemOpen} farmId={farmId} />
      <RecordPurchaseDialog
        open={dialog?.kind === "purchase"}
        onOpenChange={(o) => !o && setDialog(null)}
        farmId={farmId}
        items={activeItems}
        initialItemId={dialog?.kind === "purchase" ? dialog.itemId : undefined}
        initialQuantity={dialog?.kind === "purchase" ? dialog.quantity : undefined}
        onCreated={() => setDialog(null)}
      />
      <RecordConsumptionDialog
        open={dialog?.kind === "usage"}
        onOpenChange={(o) => !o && setDialog(null)}
        farmId={farmId}
        items={activeItems}
        initialItemId={dialog?.kind === "usage" ? dialog.itemId : undefined}
      />
      <RecordAdjustmentDialog
        open={dialog?.kind === "adjustment"}
        onOpenChange={(o) => !o && setDialog(null)}
        farmId={farmId}
        items={activeItems}
        initialItemId={dialog?.kind === "adjustment" ? dialog.itemId : undefined}
      />
    </div>
  );
}