// …/inventory/[itemId]/components/item-detail-tabs.tsx
"use client";

import { FlaskConical, History, Layers, ShoppingCart } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdjustments, useConsumptions, useLots, usePurchases } from "@/lib/hooks/useInventory";
import { useInventoryAccess } from "@/lib/inventory/access";
import { lotView } from "@/lib/inventory/insights";
import { todayInFarmTz } from "@/lib/flock-records/dates";
import type { CurrentStock } from "@/types/inventory";

import { AdjustmentsTable } from "./adjustments-table";
import { ConsumptionTable } from "./consumption-table";
import { LotsTable } from "./lots-table";
import { PurchasesTable } from "./purchases-table";

interface Props {
  item: CurrentStock;
  farmId: string;
}

/** Newest rows loaded per tab; the usage tab says so when it reaches this. */
const ROW_LIMIT = 200;

export function ItemDetailTabs({ item, farmId }: Props) {
  const access = useInventoryAccess();

  const purchasesQuery = usePurchases(farmId, item.itemId, ROW_LIMIT, 0);
  const consumptionsQuery = useConsumptions(farmId, { itemId: item.itemId, limit: ROW_LIMIT });
  const adjustmentsQuery = useAdjustments(farmId, item.itemId, ROW_LIMIT, 0);
  // Every lot, used-up and expired included: the lots tab filters them, and
  // the purchases tab needs them to know whether a delivery can still be voided.
  const lotsQuery = useLots(farmId, item.itemId, true);

  const purchases = purchasesQuery.data ?? [];
  const consumptions = consumptionsQuery.data ?? [];
  const adjustments = adjustmentsQuery.data ?? [];
  const lots = lotsQuery.data ?? [];

  // Badge counts match what each tab shows by default: voided rows are hidden.
  const purchaseCount = purchases.filter((p) => !p.voidedAt).length;
  const consumptionCount = consumptions.filter((c) => !c.voidedAt).length;
  const today = todayInFarmTz();
  const usableLots = lots.filter((l) => {
    const s = lotView(l, today).state;
    return s === "available" || s === "expiring";
  }).length;

  return (
    <Tabs defaultValue="purchases" className="w-full">
      <TabsList className="flex h-auto w-full flex-row items-center gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0 sm:inline-flex sm:w-auto sm:overflow-visible sm:rounded-lg sm:border sm:bg-background-subtle sm:p-1">
        <TabTrigger value="purchases" icon={ShoppingCart} label="Purchases" shortLabel="Buy" count={purchaseCount} loading={purchasesQuery.isLoading} />
        <TabTrigger value="consumption" icon={FlaskConical} label="Usage" shortLabel="Use" count={consumptionCount} loading={consumptionsQuery.isLoading} />
        <TabTrigger value="adjustments" icon={History} label="Adjustments" shortLabel="Adjust" count={adjustments.length} loading={adjustmentsQuery.isLoading} />
        <TabTrigger value="lots" icon={Layers} label="Batches" shortLabel="Lots" count={usableLots} loading={lotsQuery.isLoading} />
      </TabsList>

      <div className="mt-5">
        <TabsContent value="purchases" className="m-0">
          <PurchasesTable purchases={purchases} lots={lots} item={item} farmId={farmId} loading={purchasesQuery.isLoading} access={access} />
        </TabsContent>
        <TabsContent value="consumption" className="m-0">
          <ConsumptionTable consumptions={consumptions} item={item} farmId={farmId} loading={consumptionsQuery.isLoading} access={access} limit={ROW_LIMIT} />
        </TabsContent>
        <TabsContent value="adjustments" className="m-0">
          <AdjustmentsTable adjustments={adjustments} item={item} loading={adjustmentsQuery.isLoading} />
        </TabsContent>
        <TabsContent value="lots" className="m-0">
          <LotsTable lots={lots} item={item} loading={lotsQuery.isLoading} />
        </TabsContent>
      </div>
    </Tabs>
  );
}

function TabTrigger({
  value,
  icon: Icon,
  label,
  shortLabel,
  count,
  loading,
}: {
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  shortLabel: string;
  count: number;
  loading: boolean;
}) {
  return (
    <TabsTrigger
      value={value}
      className="group relative flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 border-transparent bg-transparent px-3 py-2.5 text-sm font-medium text-foreground-muted transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-primary data-[state=active]:text-foreground sm:rounded-md sm:border sm:border-transparent sm:px-3.5 sm:py-1.5 sm:data-[state=active]:border-border sm:data-[state=active]:bg-card sm:data-[state=active]:shadow-sm"
    >
      <Icon className="size-4 shrink-0" />
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{shortLabel}</span>
      {!loading && (
        <span
          className={`ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-background-subtle px-1.5 text-[10px] font-semibold tabular-nums text-foreground-muted transition-colors group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground ${count === 0 ? "opacity-60" : ""}`}
        >
          {count}
        </span>
      )}
    </TabsTrigger>
  );
}