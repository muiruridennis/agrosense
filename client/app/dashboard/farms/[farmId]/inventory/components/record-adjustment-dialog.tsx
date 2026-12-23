"use client";

import { useEffect, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CreateStockAdjustmentFormValues,
  createStockAdjustmentSchema,
} from "@/lib/schemas/inventory.schemas";
import { useRecordAdjustment } from "@/lib/hooks/useInventory";
import {
  ADJUSTMENT_REASON_LABEL,
  formatQty,
  todayISO,
  UNIT_SHORT,
} from "@/utils/inventory.utils";
import { CurrentStock, StockAdjustmentReason } from "@/types/inventory";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "./form-primitives";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  items: CurrentStock[];
  initialItemId?: string;
}

export function RecordAdjustmentDialog({
  open,
  onOpenChange,
  farmId,
  items,
  initialItemId,
}: Props) {
  const mutation = useRecordAdjustment(farmId);

  const form = useForm<CreateStockAdjustmentFormValues>({
    resolver: zodResolver(createStockAdjustmentSchema),
    defaultValues: {
      itemId: initialItemId ?? "",
      adjustmentDate: todayISO(),
      reason: StockAdjustmentReason.SPOILAGE,
      quantity: undefined,
      countedQuantity: undefined,
      description: "",
    },
  });

  const { register, control, handleSubmit, watch, reset, setValue, formState } =
    form;
  const itemId = watch("itemId");
  const reason = watch("reason");
  const countedQuantity = watch("countedQuantity");

  const selectedItem = useMemo(
    () => items.find((i) => i.itemId === itemId),
    [items, itemId],
  );

  const isRecount = reason === StockAdjustmentReason.RECOUNT;
  const delta =
    isRecount && selectedItem && countedQuantity !== undefined
      ? countedQuantity - selectedItem.quantityOnHand
      : null;

  useEffect(() => {
    if (!open) reset();
    if (open && initialItemId) setValue("itemId", initialItemId);
  }, [open, reset, initialItemId, setValue]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        itemId: values.itemId,
        adjustmentDate: values.adjustmentDate,
        reason: values.reason,
        quantity: isRecount ? undefined : values.quantity,
        countedQuantity: isRecount ? values.countedQuantity : undefined,
        description: values.description,
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>Record adjustment</DialogTitle>
          <DialogDescription>
            Spoilage, loss, theft, expiry, or a physical recount.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            <FormSection title="What & when" columns={2}>
              <FormField label="Item">
                <Controller
                  control={control}
                  name="itemId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue placeholder="Select an item" />
                      </SelectTrigger>
                      <SelectContent>
                        {items.map((i) => (
                          <SelectItem key={i.itemId} value={i.itemId}>
                            {i.itemName} · {formatQty(i.quantityOnHand, i.unit)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Date">
                <Input
                  type="date"
                  className={touchInputClass}
                  {...register("adjustmentDate")}
                />
              </FormField>
            </FormSection>

            <FormSection title="Reason" columns={2}>
              <FormField label="Adjustment reason">
                <Controller
                  control={control}
                  name="reason"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(StockAdjustmentReason).map((r) => (
                          <SelectItem key={r} value={r}>
                            {ADJUSTMENT_REASON_LABEL[r]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              {isRecount ? (
                <FormField
                  label={`Counted quantity${
                    selectedItem ? ` (${UNIT_SHORT[selectedItem.unit]})` : ""
                  }`}
                  error={formState.errors.countedQuantity?.message}
                >
                  <Input
                    type="number"
                    step="0.001"
                    min="0"
                    className={touchInputClass}
                    {...register("countedQuantity", { valueAsNumber: true })}
                  />
                  {delta !== null && Math.abs(delta) > 0.0005 && (
                    <p className="text-xs text-foreground-muted">
                      Change: {delta > 0 ? "+" : ""}
                      {formatQty(delta, selectedItem!.unit)}
                    </p>
                  )}
                  <p className="text-xs text-foreground-subtle">
                    If daily flock records are still waiting for approval,
                    approve them first. They deduct stock when approved, so
                    counting now would deduct that stock a second time.
                  </p>
                </FormField>
              ) : (
                <FormField
                  label={`Quantity to remove${
                    selectedItem ? ` (${UNIT_SHORT[selectedItem.unit]})` : ""
                  }`}
                  error={formState.errors.quantity?.message}
                >
                  <Input
                    type="number"
                    step="0.001"
                    min="0"
                    className={touchInputClass}
                    {...register("quantity", { valueAsNumber: true })}
                  />
                </FormField>
              )}
            </FormSection>

            <FormSection title="Details" columns={1}>
              <FormField
                label="Description"
                span="full"
                error={formState.errors.description?.message}
              >
                <Textarea
                  {...register("description")}
                  rows={3}
                  maxLength={1000}
                  placeholder="Explain what happened"
                />
              </FormField>
            </FormSection>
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
            <Button
              type="submit"
              className="h-11 sm:h-10"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Recording..." : "Record adjustment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
