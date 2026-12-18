// …/inventory/components/deactivate-item-dialog.tsx
//
// The API refuses to deactivate an item that still has stock (409), so say so
// up front and offer the fix, instead of letting someone try. The old "reason"
// box was never sent anywhere, so it's gone.
"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUpdateStockItem } from "@/lib/hooks/useInventory";
import type { CurrentStock } from "@/types/inventory";
import { formatQty } from "@/utils/inventory.utils";

import {
  compactDialogClass,
  dialogBodyClass,
  dialogFooterClass,
} from "./form-primitives";

interface Props {
  item: CurrentStock | null;
  mode: "deactivate" | "reactivate";
  onOpenChange: (open: boolean) => void;
  farmId: string;
  /** Offered when stock on hand blocks deactivation. */
  onRecordAdjustment?: () => void;
}

const HAS_STOCK = 0.0005;

export function DeactivateItemDialog({
  item,
  mode,
  onOpenChange,
  farmId,
  onRecordAdjustment,
}: Props) {
  const open = !!item;
  const mutation = useUpdateStockItem(farmId, item?.itemId ?? "");
  const isDeactivate = mode === "deactivate";
  const blocked = isDeactivate && !!item && item.quantityOnHand > HAS_STOCK;

  const confirm = () =>
    mutation.mutate(
      { isActive: !isDeactivate },
      { onSuccess: () => onOpenChange(false) },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={compactDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>
            {isDeactivate ? "Deactivate item" : "Reactivate item"}
          </DialogTitle>
          <DialogDescription>
            {isDeactivate
              ? "The item is hidden from the main list and can't be bought or used. Its history is kept and it can be reactivated later."
              : "This item will show up again in your inventory."}
          </DialogDescription>
        </DialogHeader>

        <div className={dialogBodyClass}>
          {blocked && item ? (
            <div className="rounded-md bg-warning-bg px-3 py-2.5 text-sm text-warning">
              <span className="font-medium">{item.itemName}</span> still has{" "}
              {formatQty(item.quantityOnHand, item.unit)} in stock. Use it up,
              or record an adjustment to write it off, before deactivating.
            </div>
          ) : (
            <p className="text-sm text-foreground-muted">
              <span className="font-medium text-foreground">
                {item?.itemName}
              </span>{" "}
              {isDeactivate
                ? "will be deactivated."
                : "will become available for purchases and usage again."}
            </p>
          )}
        </div>

        <DialogFooter className={dialogFooterClass}>
          <Button
            type="button"
            variant="outline"
            className="h-11 sm:h-10"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          {blocked ? (
            onRecordAdjustment && (
              <Button
                type="button"
                className="h-11 sm:h-10"
                onClick={onRecordAdjustment}
              >
                Record adjustment
              </Button>
            )
          ) : (
            <Button
              type="button"
              variant={isDeactivate ? "destructive" : "default"}
              className="h-11 sm:h-10"
              disabled={mutation.isPending}
              onClick={confirm}
            >
              {mutation.isPending
                ? "Saving..."
                : isDeactivate
                  ? "Deactivate"
                  : "Reactivate"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
