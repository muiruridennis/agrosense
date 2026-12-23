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
  CreateStockConsumptionFormValues,
  createStockConsumptionSchema,
} from "@/lib/schemas/inventory.schemas";
import { useRecordConsumption } from "@/lib/hooks/useInventory";
import { useFarmFlocks } from "@/lib/hooks/usePoultry";
import { flockLabel } from "@/lib/inventory/flock-label";
import {
  formatMoney,
  formatQty,
  todayISO,
  UNIT_SHORT,
} from "@/utils/inventory.utils";
import type { Flock } from "@/types";
import { CurrentStock, StockCategory } from "@/types/inventory";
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

export function RecordConsumptionDialog({
  open,
  onOpenChange,
  farmId,
  items,
  initialItemId,
}: Props) {
  const mutation = useRecordConsumption(farmId);
  const flocksQuery = useFarmFlocks(farmId, "active");
  const flocks: Flock[] = flocksQuery.data ?? [];

  const form = useForm<CreateStockConsumptionFormValues>({
    resolver: zodResolver(createStockConsumptionSchema),
    defaultValues: {
      itemId: initialItemId ?? "",
      consumptionDate: todayISO(),
      quantity: 1,
      flockId: null,
      consumptionReason: "",
      notes: "",
    },
  });

  const { register, control, handleSubmit, watch, reset, setValue, formState } =
    form;
  const itemId = watch("itemId");
  const quantity = watch("quantity");
  const flockId = watch("flockId");

  const selectedItem = useMemo(
    () => items.find((i) => i.itemId === itemId),
    [items, itemId],
  );

  const unitCost = selectedItem
    ? selectedItem.stockValue / Math.max(selectedItem.quantityOnHand, 0.0001)
    : 0;
  const totalCost = quantity * unitCost;
  const exceeds =
    selectedItem !== undefined && quantity > selectedItem.quantityOnHand;
  // A flock's daily feed is normally recorded on its daily record, which
  // deducts stock on approval. Recording it here as well counts it twice.
  const dailyRecordCovers =
    !!flockId &&
    (selectedItem?.category === StockCategory.FEED ||
      selectedItem?.category === StockCategory.SUPPLEMENT);

  useEffect(() => {
    if (!open) reset();
    if (open && initialItemId) setValue("itemId", initialItemId);
  }, [open, reset, initialItemId, setValue]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        itemId: values.itemId,
        consumptionDate: values.consumptionDate,
        quantity: values.quantity,
        flockId: values.flockId ?? null,
        consumptionReason: values.consumptionReason || undefined,
        notes: values.notes || undefined,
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
          <DialogTitle>Record consumption</DialogTitle>
          <DialogDescription>
            Deducts stock using earliest-expiry lots first.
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
                        {items
                          .filter((i) => i.isActive && i.quantityOnHand > 0)
                          .map((i) => (
                            <SelectItem key={i.itemId} value={i.itemId}>
                              {i.itemName} ·{" "}
                              {formatQty(i.quantityOnHand, i.unit)}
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
                  max={todayISO()}
                  className={touchInputClass}
                  {...register("consumptionDate")}
                />
              </FormField>
            </FormSection>

            <FormSection title="Quantity" columns={2}>
              <FormField
                label={`Quantity${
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
                {exceeds && (
                  <p className="text-xs text-[var(--color-danger)]">
                    Exceeds on-hand (
                    {formatQty(selectedItem.quantityOnHand, selectedItem.unit)})
                  </p>
                )}
              </FormField>

              <FormField label="Estimated cost">
                <div
                  className={`${touchInputClass} flex items-center rounded-md border border-[var(--color-input)] bg-[var(--color-background-subtle)] px-3 text-sm font-medium`}
                >
                  {formatMoney(totalCost)}
                </div>
              </FormField>
            </FormSection>

            <FormSection title="Context" columns={2}>
              <FormField label="Flock (optional)">
                <Controller
                  control={control}
                  name="flockId"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "__none__"}
                      onValueChange={(v) =>
                        field.onChange(v === "__none__" ? null : v)
                      }
                    >
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue placeholder="General use" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">General use</SelectItem>
                        {flocks.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {flockLabel(f)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              {dailyRecordCovers && (
                <div className="rounded-md bg-warning-bg px-3 py-2 text-xs text-warning sm:col-span-2">
                  Daily feed and supplements for a flock are normally recorded
                  on its daily record, which deducts stock when it is approved.
                  Recording the same use here counts it twice.
                </div>
              )}

              <FormField label="Reason (optional)">
                <Input
                  {...register("consumptionReason")}
                  placeholder="e.g. Daily feeding"
                  maxLength={200}
                  className={touchInputClass}
                />
              </FormField>
            </FormSection>

            <FormSection title="Notes" columns={1}>
              <FormField label="Notes (optional)" span="full">
                <Textarea {...register("notes")} rows={2} maxLength={1000} />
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
              disabled={mutation.isPending || exceeds}
            >
              {mutation.isPending ? "Recording..." : "Record consumption"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
