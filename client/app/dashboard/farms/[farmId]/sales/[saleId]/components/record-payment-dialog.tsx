// …/sales/[saleId]/components/record-payment-dialog.tsx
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
  FormField,
  FormSection,
  compactDialogClass,
  dialogBodyClass,
  dialogFooterClass,
  touchInputClass,
} from "@/app/dashboard/components/form-primitives";
import {
  recordPaymentSchema,
  type RecordPaymentFormValues,
} from "@/lib/schemas/sales.schemas";
import { useRecordPayment } from "@/lib/hooks/useSales";
import type { SaleView } from "@/types/sales";
import { SalePaymentMethod } from "@/types/sales";
import {
  METHOD_LABEL,
  formatMoney,
  outstandingOf,
  todayISO,
} from "@/utils/sales.utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  sale: SaleView;
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  farmId,
  sale,
}: Props) {
  const mutation = useRecordPayment(farmId, sale.id);
  const owed = outstandingOf(sale);

  const form = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      amount: owed,
      paidDate: todayISO(),
      method: SalePaymentMethod.CASH,
      reference: "",
      notes: "",
    },
  });

  const { register, control, handleSubmit, reset, formState } = form;

  useEffect(() => {
    if (open) {
      reset({
        amount: owed,
        paidDate: todayISO(),
        method: SalePaymentMethod.CASH,
        reference: "",
        notes: "",
      });
    }
  }, [open, owed, reset]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        amount: values.amount,
        paidDate: values.paidDate,
        method: values.method,
        reference: values.reference || undefined,
        notes: values.notes || undefined,
        clientRequestId: crypto.randomUUID(),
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
      <DialogContent className={compactDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            Outstanding on this sale: {formatMoney(owed)}. Overpayment is
            rejected; duplicate references are refused.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className={`${dialogBodyClass} space-y-4`}>
            <FormSection columns={2}>
              <FormField
                label="Amount"
                error={formState.errors.amount?.message}
              >
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className={touchInputClass}
                  {...register("amount", { valueAsNumber: true })}
                />
              </FormField>
              <FormField
                label="Date paid"
                error={formState.errors.paidDate?.message}
              >
                <Input
                  type="date"
                  className={touchInputClass}
                  {...register("paidDate")}
                />
              </FormField>
              <FormField
                label="Method"
                error={formState.errors.method?.message}
              >
                <Controller
                  control={control}
                  name="method"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(SalePaymentMethod).map((m) => (
                          <SelectItem key={m} value={m}>
                            {METHOD_LABEL[m]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <FormField label="Reference (optional)">
                <Input
                  className={touchInputClass}
                  maxLength={100}
                  placeholder="M-Pesa code or bank ref"
                  {...register("reference")}
                />
              </FormField>
              <FormField label="Notes (optional)" span="full">
                <Textarea rows={2} maxLength={500} {...register("notes")} />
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
              {mutation.isPending ? "Recording..." : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}