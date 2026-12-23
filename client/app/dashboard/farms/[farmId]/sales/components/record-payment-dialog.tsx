"use client";

import { z } from "zod";
import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  dialogBodyClass,
  dialogFooterClass,
  FormField,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";
import { useSalePaymentMutations } from "@/lib/hooks/useSales";
import { formatMoney, METHOD_LABEL, todayISO } from "@/utils/sales.utils";
import { SalePaymentMethod, type SaleView } from "@/types/sales";

const schema = z.object({
  amount: z.number().positive("Enter an amount greater than zero"),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  method: z.nativeEnum(SalePaymentMethod),
  reference: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
type Values = z.infer<typeof schema>;

export function RecordPaymentDialog({
  open,
  onOpenChange,
  farmId,
  sale,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  sale: SaleView;
}) {
  const mutations = useSalePaymentMutations(farmId, sale.id);
  const today = todayISO();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: sale.settlement?.outstanding ?? 0,
      paidDate: today,
      method: SalePaymentMethod.CASH,
      reference: "",
      notes: "",
    },
  });

  const owed = sale.settlement?.outstanding ?? 0;
  const amount = Number(useWatch({ control: form.control, name: "amount" })) || 0;
  const request = useRef<{ body: string; id: string } | null>(null);

  useEffect(() => {
    request.current = null;
    if (open)
      form.reset({
        amount: sale.settlement?.outstanding ?? 0,
        paidDate: today,
        method: SalePaymentMethod.CASH,
        reference: "",
        notes: "",
      });
    // Not on every refetch of `sale`, which would wipe what is being typed.
  }, [open, sale.id]);

  const submit = form.handleSubmit(async (values) => {
    if (values.amount > owed + 0.001) {
      form.setError("amount", { message: `Only ${formatMoney(owed)} is owed` });
      return;
    }
    const body = {
      amount: values.amount,
      paidDate: values.paidDate,
      method: values.method,
      reference: values.reference || undefined,
      notes: values.notes || undefined,
    };
    const key = JSON.stringify(body);
    if (request.current?.body !== key)
      request.current = { body: key, id: crypto.randomUUID() };
    try {
      await mutations.record.mutateAsync({ ...body, clientRequestId: request.current.id });
      onOpenChange(false);
    } catch (error) {
      form.setError("root", {
        message: error instanceof Error ? error.message : "Payment wasn’t saved. Try again.",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>{formatMoney(owed)} is owed on this sale.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-5`}>
            {form.formState.errors.root && (
              <p role="alert" className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{form.formState.errors.root.message}</p>
            )}
            <div>
              <FormField label="Amount received (KES)" error={form.formState.errors.amount?.message}>
                <Input type="number" inputMode="decimal" step="0.01" onFocus={(e) => e.target.select()} className="h-16 text-center text-3xl font-semibold tabular-nums md:text-3xl" {...form.register("amount", { valueAsNumber: true })} />
              </FormField>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-sm text-foreground-muted" aria-live="polite">
                  {amount > owed + 0.001 ? "More than is owed" : `${formatMoney(Math.max(owed - amount, 0))} left after this`}
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => form.setValue("amount", owed, { shouldValidate: true })}>Full balance</Button>
              </div>
            </div>
            <Controller control={form.control} name="method" render={({ field }) => (
              <div className="segmented grid w-full grid-cols-4" role="group" aria-label="Payment method">
                {Object.values(SalePaymentMethod).map((m) => (
                  <button key={m} type="button" className="segmented-item h-10" aria-pressed={field.value === m} onClick={() => field.onChange(m)}>{METHOD_LABEL[m]}</button>
                ))}
              </div>
            )} />
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Date paid" error={form.formState.errors.paidDate?.message}>
                <Input type="date" max={today} className={touchInputClass} {...form.register("paidDate")} />
              </FormField>
              <FormField label="Reference (optional)">
                <Input className={touchInputClass} placeholder="M-Pesa code or bank ref" {...form.register("reference")} />
              </FormField>
            </div>
            <FormField label="Notes (optional)">
              <Textarea rows={2} {...form.register("notes")} />
            </FormField>
          </div>
          <DialogFooter className={dialogFooterClass}>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutations.record.isPending}>
              {mutations.record.isPending ? "Saving…" : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}