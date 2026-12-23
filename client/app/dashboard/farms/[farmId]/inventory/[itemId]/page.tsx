// app/dashboard/farms/[farmId]/inventory/[itemId]/page.tsx
"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentStockItem, useLots } from "@/lib/hooks/useInventory";
import { usePendingById } from "@/lib/hooks/usePendingStock";
import { useScope } from "@/lib/hooks/useScope";
import { useInventoryAccess } from "@/lib/inventory/access";

import { DeactivateItemDialog } from "../components/deactivate-item-dialog";
import { EditItemDialog } from "../components/edit-item-dialog";
import { RecordAdjustmentDialog } from "../components/record-adjustment-dialog";
import { RecordConsumptionDialog } from "../components/record-consumption-dialog";
import { RecordPurchaseDialog } from "../components/record-purchase-dialog";
import { ItemDetailTabs } from "./components/item-detail-tabs";
import { ItemHeader } from "./components/item-header";

interface Props {
  params: Promise<{ itemId: string }>;
}

export default function ItemDetailPage({ params }: Props) {
  const { itemId } = use(params);
  const { farmId } = useScope();
  const access = useInventoryAccess();
  const id = farmId ?? "";

  const detailQuery = useCurrentStockItem(id, itemId);
  // Whether any stock was ever recorded decides what the edit dialog says
  // about units. Shares its cache entry with the Batches tab.
  const lotsQuery = useLots(id, itemId, true);
  const { byId: pendingById } = usePendingById(id);

  const [editOpen, setEditOpen] = useState(false);
  const [deactivateMode, setDeactivateMode] = useState<
    "deactivate" | "reactivate" | null
  >(null);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [consumeOpen, setConsumeOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const item = detailQuery.data;
  const back = `/dashboard/farms/${farmId}/inventory`;

  return (
    <div className="space-y-6">
      <Link
        href={back}
        className="inline-flex items-center gap-1.5 text-sm text-foreground-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to inventory
      </Link>

      {detailQuery.isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!detailQuery.isLoading && !item && (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <PackageSearch className="size-10 text-foreground-subtle" />
          <div>
            <p className="font-medium">Stock item not found</p>
            <p className="text-sm text-foreground-muted">
              It may have been removed or belongs to a different farm.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={back}>Back to inventory</Link>
          </Button>
        </Card>
      )}

      {item && (
        <>
          <ItemHeader
            item={item}
            pending={pendingById.get(item.itemId)}
            access={access}
            onEdit={() => setEditOpen(true)}
            onDeactivate={() => setDeactivateMode("deactivate")}
            onReactivate={() => setDeactivateMode("reactivate")}
            onRecordPurchase={() => setPurchaseOpen(true)}
            onRecordConsumption={() => setConsumeOpen(true)}
            onRecordAdjustment={() => setAdjustOpen(true)}
          />
          <ItemDetailTabs item={item} farmId={id} />

          <EditItemDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            item={item}
            farmId={id}
            hasLots={(lotsQuery.data?.length ?? 0) > 0}
          />
          <DeactivateItemDialog
            item={deactivateMode ? item : null}
            mode={deactivateMode ?? "deactivate"}
            onOpenChange={(o) => !o && setDeactivateMode(null)}
            farmId={id}
            onRecordAdjustment={() => {
              setDeactivateMode(null);
              setAdjustOpen(true);
            }}
          />
          <RecordPurchaseDialog
            open={purchaseOpen}
            onOpenChange={setPurchaseOpen}
            farmId={id}
            items={[item]}
            initialItemId={item.itemId}
          />
          <RecordConsumptionDialog
            open={consumeOpen}
            onOpenChange={setConsumeOpen}
            farmId={id}
            items={[item]}
            initialItemId={item.itemId}
          />
          <RecordAdjustmentDialog
            open={adjustOpen}
            onOpenChange={setAdjustOpen}
            farmId={id}
            items={[item]}
            initialItemId={item.itemId}
          />
        </>
      )}
    </div>
  );
}
