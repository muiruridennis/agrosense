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
  CreateStockPurchaseFormValues,
  createStockPurchaseSchema,
} from "@/lib/schemas/inventory.schemas";
import { useRecordPurchase } from "@/lib/hooks/useInventory";
import {
  formatMoney,
  formatQty,
  todayISO,
  UNIT_SHORT,
} from "@/utils/inventory.utils";
import { CurrentStock } from "@/types/inventory";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  touchInputClass,
  wideDialogClass,
} from "./form-primitives";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  items: CurrentStock[];
  onCreated?: () => void;
  initialItemId?: string;
  /** Opens with this quantity (in purchase units) — e.g. a suggested reorder. */
  initialQuantity?: number;
}

export function RecordPurchaseDialog({
  open,
  onOpenChange,
  farmId,
  items,
  onCreated,
  initialItemId,
  initialQuantity,
}: Props) {
  const mutation = useRecordPurchase(farmId);

  const form = useForm<CreateStockPurchaseFormValues>({
    resolver: zodResolver(createStockPurchaseSchema),
    defaultValues: {
      itemId: initialItemId ?? "",
      purchaseDate: todayISO(),
      quantity: initialQuantity ?? 1,
      costPerUnit: 0,
      supplierName: "",
      supplierPhone: "",
      batchNumber: "",
      expiryDate: "",
      deliveryDate: "",
      invoiceNumber: "",
      notes: "",
      qcAppearance: "",
      qcSmell: "",
      qcMoisture: "",
      qcNotes: "",
      qcPassed: undefined,
    },
  });

  const { register, control, handleSubmit, watch, reset, setValue, formState } =
    form;
  const itemId = watch("itemId");
  const quantity = watch("quantity");
  const costPerUnit = watch("costPerUnit");

  const selectedItem = useMemo(
    () => items.find((i) => i.itemId === itemId),
    [items, itemId],
  );

  const baseQty = selectedItem
    ? quantity * selectedItem.unitsPerPurchaseUnit
    : 0;
  const baseCostPerUnit = selectedItem
    ? costPerUnit / selectedItem.unitsPerPurchaseUnit
    : 0;
  const totalCost = quantity * costPerUnit;

  useEffect(() => {
    if (!open) reset();
    if (open && initialItemId) setValue("itemId", initialItemId);
    if (open && initialQuantity) setValue("quantity", initialQuantity);
  }, [open, reset, initialItemId, initialQuantity, setValue]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        itemId: values.itemId,
        purchaseDate: values.purchaseDate,
        quantity: values.quantity,
        costPerUnit: values.costPerUnit,
        supplierName: values.supplierName,
        supplierPhone: values.supplierPhone || undefined,
        batchNumber: values.batchNumber || undefined,
        expiryDate: values.expiryDate || undefined,
        deliveryDate: values.deliveryDate || undefined,
        invoiceNumber: values.invoiceNumber || undefined,
        notes: values.notes || undefined,
        qualityCheck:
          values.qcAppearance ||
          values.qcSmell ||
          values.qcMoisture ||
          values.qcNotes ||
          values.qcPassed !== undefined
            ? {
                appearance: values.qcAppearance || undefined,
                smell: values.qcSmell || undefined,
                moisture: values.qcMoisture || undefined,
                notes: values.qcNotes || undefined,
                passedQC: values.qcPassed,
              }
            : undefined,
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
          onCreated?.();
        },
      },
    );
  });

  const qtyUnit = selectedItem?.purchaseUnit
    ? UNIT_SHORT[selectedItem.purchaseUnit]
    : selectedItem
      ? UNIT_SHORT[selectedItem.unit]
      : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={wideDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>Record purchase</DialogTitle>
          <DialogDescription>
            Stock received. Cost is expensed on consumption, not here.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            <FormSection title="What & when" columns={3}>
              <FormField label="Item" span="2">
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
                          .filter((i) => i.isActive)
                          .map((i) => (
                            <SelectItem key={i.itemId} value={i.itemId}>
                              {i.itemName}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Purchase date">
                <Input
                  type="date"
                  className={touchInputClass}
                  {...register("purchaseDate")}
                />
              </FormField>
            </FormSection>

            <FormSection title="Quantity & cost" columns={3}>
              <FormField
                label={`Quantity${qtyUnit ? ` (${qtyUnit})` : ""}`}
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

              <FormField label={`Cost per ${qtyUnit || "unit"}`}>
                <Input
                  type="number"
                  step="0.0001"
                  min="0"
                  className={touchInputClass}
                  {...register("costPerUnit", { valueAsNumber: true })}
                />
              </FormField>

              <FormField label="Total cost">
                <div
                  className={`${touchInputClass} flex items-center rounded-md border border-[var(--color-input)] bg-[var(--color-background-subtle)] px-3 text-sm font-medium`}
                >
                  {formatMoney(totalCost)}
                </div>
              </FormField>

              {selectedItem && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <div className="surface-inset flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md p-3 text-xs">
                    <span className="text-[var(--color-foreground-subtle)]">
                      Conversion:
                    </span>
                    <span className="font-medium">
                      {quantity} × {selectedItem.unitsPerPurchaseUnit} ={" "}
                      {formatQty(baseQty, selectedItem.unit)}
                    </span>
                    {baseCostPerUnit > 0 && (
                      <span className="text-[var(--color-foreground-muted)]">
                        {formatMoney(baseCostPerUnit)} per{" "}
                        {UNIT_SHORT[selectedItem.unit]}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </FormSection>

            <FormSection title="Supplier" columns={3}>
              <FormField
                label="Supplier"
                span="2"
                error={formState.errors.supplierName?.message}
              >
                <Input
                  {...register("supplierName")}
                  placeholder="e.g. Kienyeji Feeds Ltd"
                  className={touchInputClass}
                />
              </FormField>
              <FormField label="Phone (optional)">
                <Input
                  {...register("supplierPhone")}
                  className={touchInputClass}
                />
              </FormField>
              <FormField label="Invoice # (optional)">
                <Input
                  {...register("invoiceNumber")}
                  className={touchInputClass}
                />
              </FormField>
              <FormField label="Batch # (optional)">
                <Input
                  {...register("batchNumber")}
                  className={touchInputClass}
                />
              </FormField>
              <FormField
                label="Expiry date (optional)"
                error={formState.errors.expiryDate?.message}
              >
                <Input
                  type="date"
                  min={todayISO()}
                  className={touchInputClass}
                  {...register("expiryDate")}
                />
              </FormField>
            </FormSection>

            <FormSection title="Quality check (optional)" columns={3}>
              <FormField label="Appearance">
                <Input
                  {...register("qcAppearance")}
                  placeholder="good / discoloured / mouldy"
                  className={touchInputClass}
                />
              </FormField>
              <FormField label="Smell">
                <Input
                  {...register("qcSmell")}
                  placeholder="normal / sour / off"
                  className={touchInputClass}
                />
              </FormField>
              <FormField label="Moisture">
                <Input
                  {...register("qcMoisture")}
                  placeholder="normal / wet / dry"
                  className={touchInputClass}
                />
              </FormField>
              <FormField label="QC notes" span="full">
                <Textarea {...register("qcNotes")} rows={2} maxLength={500} />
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
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Recording..." : "Record purchase"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
