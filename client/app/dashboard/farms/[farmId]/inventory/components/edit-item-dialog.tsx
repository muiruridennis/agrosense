"use client";

import { useEffect, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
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
  UpdateStockItemFormValues,
  updateStockItemSchema,
} from "@/lib/schemas/inventory.schemas";
import { useStockItems, useUpdateStockItem } from "@/lib/hooks/useInventory";
import { CATEGORY_LABEL } from "@/utils/inventory.utils";
import { CurrentStock, StockCategory, StockItem } from "@/types/inventory";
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
  item: CurrentStock | null;
  farmId: string;
  hasLots?: boolean;
}

export function EditItemDialog({
  open,
  onOpenChange,
  item,
  farmId,
  hasLots = true,
}: Props) {
  const itemId = item?.itemId ?? "";
  const mutation = useUpdateStockItem(farmId, itemId);

  // CurrentStock doesn't carry description/notes, so read them from the item
  // itself — otherwise the fields open blank and you can't see what's there.
  const itemsQuery = useStockItems(farmId, undefined, true);
  const stockItem = (itemsQuery.data as StockItem[] | undefined)?.find(
    (i) => i.id === itemId,
  );

  const defaults = useMemo<UpdateStockItemFormValues>(
    () => ({
      category: item?.category,
      name: item?.itemName ?? "",
      description: stockItem?.description ?? "",
      minStockLevel: item?.minStockLevel ?? 0,
      optimalStockDays: item?.optimalStockDays ?? 14,
      leadTimeDays: item?.leadTimeDays ?? 3,
      notes: stockItem?.notes ?? "",
    }),
    [item, stockItem],
  );

  const form = useForm<UpdateStockItemFormValues>({
    resolver: zodResolver(updateStockItemSchema),
    defaultValues: defaults,
  });

  const { control, register, handleSubmit, reset, formState } = form;

  useEffect(() => {
    if (open) reset(defaults);
  }, [open, defaults, reset]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        category: values.category,
        name: values.name,
        description: values.description || undefined,
        minStockLevel: values.minStockLevel,
        optimalStockDays: values.optimalStockDays,
        leadTimeDays: values.leadTimeDays,
        notes: values.notes || undefined,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>Edit item</DialogTitle>
          <DialogDescription>
            {hasLots
              ? "Units are locked because stock has already been recorded."
              : "Units can't be changed from this screen."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            <FormSection title="Identification" columns={3}>
              <FormField
                label="Name"
                span="2"
                error={formState.errors.name?.message}
              >
                <Input
                  {...register("name")}
                  maxLength={150}
                  className={touchInputClass}
                />
              </FormField>

              <FormField label="Category">
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(StockCategory).map((c) => (
                          <SelectItem key={c} value={c}>
                            {CATEGORY_LABEL[c]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Description (optional)" span="full">
                <Textarea
                  {...register("description")}
                  rows={2}
                  maxLength={200}
                />
              </FormField>
            </FormSection>

            <FormSection title="Units (locked)" columns={3}>
              <LockedField label="Tracking unit" value={item?.unit ?? "—"} />
              <LockedField
                label="Purchase unit"
                value={item?.purchaseUnit ?? "Same as tracking"}
              />
              <LockedField
                label="Units per purchase unit"
                value={String(item?.unitsPerPurchaseUnit ?? 1)}
              />
            </FormSection>

            <FormSection title="Thresholds" columns={3}>
              <FormField label="Min stock level">
                <Input
                  type="number"
                  step="0.001"
                  min="0"
                  className={touchInputClass}
                  {...register("minStockLevel", { valueAsNumber: true })}
                />
              </FormField>

              <FormField label="Optimal days of supply">
                <Input
                  type="number"
                  step="1"
                  min="0"
                  max="365"
                  className={touchInputClass}
                  {...register("optimalStockDays", { valueAsNumber: true })}
                />
              </FormField>

              <FormField label="Lead time (days)">
                <Input
                  type="number"
                  step="1"
                  min="0"
                  max="90"
                  className={touchInputClass}
                  {...register("leadTimeDays", { valueAsNumber: true })}
                />
              </FormField>
            </FormSection>

            <FormSection title="Notes" columns={1}>
              <FormField label="Notes (optional)" span="full">
                <Textarea {...register("notes")} rows={2} maxLength={500} />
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
              {mutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LockedField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-[var(--color-foreground-muted)]">
        {label}
      </p>
      <div
        className={`${touchInputClass} flex items-center justify-between rounded-md border border-[var(--color-border)] bg-[var(--color-background-subtle)] px-3 text-sm text-[var(--color-foreground-muted)]`}
      >
        <span className="truncate capitalize">{value}</span>
        <Lock className="ml-2 size-3.5 shrink-0 text-[var(--color-foreground-subtle)]" />
      </div>
    </div>
  );
}
