// …/sales/[saleId]/components/edit-sale-dialog.tsx
"use client";

import { useEffect, useMemo } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Plus, Trash2 } from "lucide-react";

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
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  touchInputClass,
  wideDialogClass,
} from "@/app/dashboard/components/form-primitives";
import {
  updateSaleSchema,
  type UpdateSaleFormValues,
} from "@/lib/schemas/sales.schemas";
import { useUpdateSale } from "@/lib/hooks/useSales";
import { useStockItems } from "@/lib/hooks/useInventory";
import type { SaleView } from "@/types/sales";
import { SaleCategory, SaleUnit } from "@/types/sales";
import {
  CATEGORY_LABEL,
  UNIT_LABEL,
  formatMoney,
} from "@/utils/sales.utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  sale: SaleView;
  canEdit: boolean;
  canEditNotes: boolean;
  reason?: string;
}

export function EditSaleDialog({
  open,
  onOpenChange,
  farmId,
  sale,
  canEdit,
  canEditNotes,
  reason,
}: Props) {
  const mutation = useUpdateSale(farmId, sale.id);
  const itemsQuery = useStockItems(farmId);
  const stockItems = (itemsQuery.data ?? []).filter((i) => i.isActive);

  const defaults = useMemo<UpdateSaleFormValues>(
    () => ({
      saleDate: sale.saleDate,
      category: sale.category,
      dueDate: sale.dueDate ?? "",
      notes: sale.notes ?? "",
      lines: sale.lines.map((l) => ({
        id: l.id,
        description: l.description,
        quantity: l.quantity,
        unit: l.unit,
        unitPrice: l.unitPrice,
        stockItemId: l.stockItemId,
      })),
    }),
    [sale],
  );

  const form = useForm<UpdateSaleFormValues>({
    resolver: zodResolver(updateSaleSchema),
    defaultValues: defaults,
  });
  const { control, register, handleSubmit, watch, reset, formState } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const lines = watch("lines");
  const total = useMemo(
    () =>
      (lines ?? []).reduce(
        (s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
        0,
      ),
    [lines],
  );

  useEffect(() => {
    if (open) reset(defaults);
  }, [open, defaults, reset]);

  const onSubmit = handleSubmit((values) => {
    if (!canEdit) {
      // Notes-only edit
      mutation.mutate(
        { notes: values.notes || undefined },
        { onSuccess: () => onOpenChange(false) },
      );
      return;
    }
    mutation.mutate(
      {
        saleDate: values.saleDate,
        category: values.category,
        dueDate: values.dueDate || null,
        notes: values.notes || undefined,
        lines: values.lines.map((l) => ({
          id: l.id ?? undefined,
          description: l.description,
          quantity: l.quantity,
          unit: l.unit,
          unitPrice: l.unitPrice,
          stockItemId: l.stockItemId ?? undefined,
        })),
        expectedTotal: total,
      },
      { onSuccess: () => onOpenChange(false) },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={wideDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>Edit sale</DialogTitle>
          <DialogDescription>
            {canEdit
              ? "Lines replace the whole set. Lines with goods already dispatched can't be removed or shrunk below what was sent."
              : reason ?? "Only notes can be edited on this sale."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className={`${dialogBodyClass} space-y-6`}>
            {canEdit ? (
              <>
                <FormSection title="Details" columns={3}>
                  <FormField label="Sale date">
                    <Input
                      type="date"
                      className={touchInputClass}
                      {...register("saleDate")}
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
                            {Object.values(SaleCategory).map((c) => (
                              <SelectItem key={c} value={c}>
                                {CATEGORY_LABEL[c]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                  <FormField label="Due date (credit only)">
                    <Input
                      type="date"
                      className={touchInputClass}
                      {...register("dueDate")}
                    />
                  </FormField>
                </FormSection>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-foreground-subtle)]">
                      Lines
                    </h3>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        append({
                          description: "",
                          quantity: 1,
                          unit: SaleUnit.UNIT,
                          unitPrice: 0,
                          stockItemId: null,
                        })
                      }
                    >
                      <Plus className="mr-1 size-3.5" />
                      Add line
                    </Button>
                  </div>

                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="grid grid-cols-12 gap-2 rounded-lg border border-border p-3"
                    >
                      <div className="col-span-12 sm:col-span-4">
                        <Input
                          className={touchInputClass}
                          {...register(`lines.${index}.description`)}
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <Input
                          type="number"
                          step="0.001"
                          min="0"
                          className={touchInputClass}
                          {...register(`lines.${index}.quantity`, {
                            valueAsNumber: true,
                          })}
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <Controller
                          control={control}
                          name={`lines.${index}.unit`}
                          render={({ field: f }) => (
                            <Select value={f.value} onValueChange={f.onChange}>
                              <SelectTrigger className={touchInputClass}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.values(SaleUnit).map((u) => (
                                  <SelectItem key={u} value={u}>
                                    {UNIT_LABEL[u]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          className={touchInputClass}
                          {...register(`lines.${index}.unitPrice`, {
                            valueAsNumber: true,
                          })}
                        />
                      </div>
                      <div className="col-span-1 flex items-center justify-end">
                        {fields.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-9 text-danger"
                            aria-label="Remove line"
                            onClick={() => remove(index)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-end border-t border-border pt-3 text-sm">
                    <span className="text-foreground-muted">Total:&nbsp;</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(total)}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-start gap-2 rounded-md bg-muted px-3 py-2.5 text-sm text-foreground-muted">
                <Lock className="mt-0.5 size-4 shrink-0" />
                <span>
                  Terms are locked because the buyer confirmed (or the sale is
                  fixed). Only notes can be changed.
                </span>
              </div>
            )}

            <FormSection title="Notes" columns={1}>
              <FormField label="Notes (optional)" span="full">
                <Textarea rows={3} maxLength={1000} {...register("notes")} />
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
              disabled={mutation.isPending || (!canEdit && !canEditNotes)}
            >
              {mutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}