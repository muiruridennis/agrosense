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
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CreateCostFormValues,
  createCostSchema,
} from "@/lib/schemas/finance.schemas";
import { useCreateCost } from "@/lib/hooks/useFinance";
import { useFarmFlocks } from "@/lib/hooks/usePoultry";
import {
  COST_CATEGORY_LABEL,
  PAYMENT_METHOD_LABEL,
  periodRange,
  UNIT_LABEL,
} from "@/utils/finance.utils";
import { CostCategory, FinanceUnit, PaymentMethod } from "@/types/finance";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function AddCostDialog({ open, onOpenChange, farmId }: Props) {
  const mutation = useCreateCost(farmId);
  const flocksQuery = useFarmFlocks(farmId, "active");
  const flocks = flocksQuery.data ?? [];

  const today = periodRange("this_month").to;

  const form = useForm<CreateCostFormValues>({
    resolver: zodResolver(createCostSchema),
    defaultValues: {
      description: "",
      entryDate: today,
      category: CostCategory.FEED,
      quantity: null,
      unit: null,
      unitPrice: null,
      totalAmount: undefined as unknown as number,
      dueDate: "",
      relatedFlockId: null,
      counterparty: "",
      documentNumber: "",
      notes: "",
      payNow: false,
      paymentMethod: PaymentMethod.CASH,
      paymentReference: "",
    },
  });

  const { control, register, watch, handleSubmit, reset, setValue, formState } =
    form;
  const quantity = watch("quantity");
  const unitPrice = watch("unitPrice");
  const payNow = watch("payNow");

  // Auto-compute total when both quantity and unitPrice are set
  useEffect(() => {
    if (quantity && unitPrice) {
      setValue("totalAmount", Math.round(quantity * unitPrice * 100) / 100);
    }
  }, [quantity, unitPrice, setValue]);

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = handleSubmit((v) => {
    mutation.mutate(
      {
        description: v.description,
        entryDate: v.entryDate,
        category: v.category,
        quantity: v.quantity ?? undefined,
        unit: v.unit ?? undefined,
        unitPrice: v.unitPrice ?? undefined,
        totalAmount: v.totalAmount,
        dueDate: v.dueDate || undefined,
        relatedFlockId: v.relatedFlockId ?? null,
        counterparty: v.counterparty || undefined,
        documentNumber: v.documentNumber || undefined,
        notes: v.notes || undefined,
        payment:
          v.payNow && v.paymentMethod
            ? {
                method: v.paymentMethod,
                reference: v.paymentReference || undefined,
              }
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
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Add cost</DialogTitle>
          <DialogDescription>
            Record an expense — wages, vet visit, chicks, utilities.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            <FormSection title="What" columns={2}>
              <FormField
                label="Description"
                span="2"
                error={formState.errors.description?.message}
              >
                <Input
                  {...register("description")}
                  placeholder="e.g. Weekly wages, 2 casuals"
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
                        {Object.values(CostCategory).map((c) => (
                          <SelectItem key={c} value={c}>
                            {COST_CATEGORY_LABEL[c]}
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
                  {...register("entryDate")}
                />
              </FormField>
            </FormSection>

            <FormSection title="Amount" columns={3}>
              <FormField label="Quantity (optional)">
                <Input
                  type="number"
                  step="0.001"
                  min="0"
                  className={touchInputClass}
                  {...register("quantity", {
                    setValueAs: (v) => (v === "" ? null : Number(v)),
                  })}
                />
              </FormField>
              <FormField label="Unit (optional)">
                <Controller
                  control={control}
                  name="unit"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "__none__"}
                      onValueChange={(v) =>
                        field.onChange(
                          v === "__none__" ? null : (v as FinanceUnit),
                        )
                      }
                    >
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">—</SelectItem>
                        {Object.values(FinanceUnit).map((u) => (
                          <SelectItem key={u} value={u}>
                            {UNIT_LABEL[u]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <FormField label="Unit price (optional)">
                <Input
                  type="number"
                  step="0.0001"
                  min="0"
                  className={touchInputClass}
                  {...register("unitPrice", {
                    setValueAs: (v) => (v === "" ? null : Number(v)),
                  })}
                />
              </FormField>
              <FormField
                label="Total amount"
                span="full"
                error={formState.errors.totalAmount?.message}
              >
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className={touchInputClass}
                  {...register("totalAmount", {
                    setValueAs: (v) => (v === "" ? undefined : Number(v)),
                  })}
                />
              </FormField>
            </FormSection>

            <FormSection title="Who" columns={2}>
              <FormField label="Supplier / payee (optional)">
                <Input
                  {...register("counterparty")}
                  className={touchInputClass}
                  maxLength={150}
                />
              </FormField>
              <FormField label="Invoice / document # (optional)">
                <Input
                  {...register("documentNumber")}
                  className={touchInputClass}
                  maxLength={100}
                />
              </FormField>
              <FormField label="Due date (optional)">
                <Input
                  type="date"
                  className={touchInputClass}
                  {...register("dueDate")}
                />
              </FormField>
              <FormField label="Related flock (optional)">
                <Controller
                  control={control}
                  name="relatedFlockId"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "__none__"}
                      onValueChange={(v) =>
                        field.onChange(v === "__none__" ? null : v)
                      }
                    >
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Unassigned</SelectItem>
                        {flocks.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.name ?? f.id.slice(0, 8)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </FormSection>

            <FormSection title="Payment" columns={2}>
              <div className="flex items-center gap-2 sm:col-span-2">
                <Controller
                  control={control}
                  name="payNow"
                  render={({ field }) => (
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
                <span className="text-sm">
                  {payNow ? "Paid now" : "Paid later (payable)"}
                </span>
              </div>

              {payNow && (
                <>
                  <FormField label="Method">
                    <Controller
                      control={control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className={touchInputClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.values(PaymentMethod).map((m) => (
                              <SelectItem key={m} value={m}>
                                {PAYMENT_METHOD_LABEL[m]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                  <FormField label="Reference (M-Pesa code, etc.)">
                    <Input
                      {...register("paymentReference")}
                      className={touchInputClass}
                      maxLength={100}
                    />
                  </FormField>
                </>
              )}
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
              {mutation.isPending ? "Recording..." : "Add cost"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
