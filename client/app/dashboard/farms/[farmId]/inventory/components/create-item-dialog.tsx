"use client";

import { useEffect } from "react";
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
  CreateStockItemFormValues,
  createStockItemSchema,
} from "@/lib/schemas/inventory.schemas";
import { useCreateStockItem } from "@/lib/hooks/useInventory";
import { CATEGORY_LABEL, UNIT_LABEL } from "@/utils/inventory.utils";
import { StockCategory, StockUnit } from "@/types/inventory";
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
}

export function CreateItemDialog({ open, onOpenChange, farmId }: Props) {
  const mutation = useCreateStockItem(farmId);

  const form = useForm<CreateStockItemFormValues>({
    resolver: zodResolver(createStockItemSchema),
    defaultValues: {
      category: StockCategory.FEED,
      name: "",
      description: "",
      unit: StockUnit.KG,
      purchaseUnit: null,
      unitsPerPurchaseUnit: undefined,
      minStockLevel: 0,
      optimalStockDays: 14,
      leadTimeDays: 3,
      notes: "",
    },
  });

  const { watch, control, register, handleSubmit, reset, formState } = form;
  const unit = watch("unit");
  const purchaseUnit = watch("purchaseUnit");
  const requiresFactor = !!purchaseUnit && purchaseUnit !== unit;

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  // The conversion factor input only exists while the purchase unit differs.
  // Typing in it and then switching back would leave a NaN behind that the
  // schema rejects — on a field that is no longer on screen.
  useEffect(() => {
    if (!requiresFactor) form.setValue("unitsPerPurchaseUnit", undefined);
  }, [requiresFactor, form]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        ...values,
        purchaseUnit: values.purchaseUnit || null,
        unitsPerPurchaseUnit: requiresFactor
          ? values.unitsPerPurchaseUnit
          : undefined,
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
          <DialogTitle>Add stock item</DialogTitle>
          <DialogDescription>
            The tracking unit is what consumption is recorded in.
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
                  placeholder="e.g. Layer Mash 16%"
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
                  placeholder="Short description"
                />
              </FormField>
            </FormSection>

            <FormSection title="Units" columns={3}>
              <FormField label="Tracking unit">
                <Controller
                  control={control}
                  name="unit"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(StockUnit).map((u) => (
                          <SelectItem key={u} value={u}>
                            {UNIT_LABEL[u]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Purchase unit (optional)">
                <Controller
                  control={control}
                  name="purchaseUnit"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "__none__"}
                      onValueChange={(v) =>
                        field.onChange(
                          v === "__none__" ? null : (v as StockUnit),
                        )
                      }
                    >
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue placeholder="Same as tracking" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">
                          Same as tracking
                        </SelectItem>
                        {Object.values(StockUnit).map((u) => (
                          <SelectItem key={u} value={u}>
                            {UNIT_LABEL[u]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              {requiresFactor && (
                <FormField
                  label="Units per purchase unit"
                  error={formState.errors.unitsPerPurchaseUnit?.message}
                >
                  <Input
                    type="number"
                    step="0.001"
                    min="0"
                    className={touchInputClass}
                    {...register("unitsPerPurchaseUnit", {
                      valueAsNumber: true,
                    })}
                    placeholder="e.g. 70"
                  />
                </FormField>
              )}
            </FormSection>

            <FormSection title="Thresholds" columns={3}>
              <FormField
                label="Min stock level"
                error={formState.errors.minStockLevel?.message}
              >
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
                <Textarea
                  {...register("notes")}
                  rows={2}
                  maxLength={500}
                  placeholder="Anything else worth recording"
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
              {mutation.isPending ? "Creating..." : "Create item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
