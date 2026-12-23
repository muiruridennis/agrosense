// …/sales/components/create-sale-dialog.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react";
import { addDays, format, parseISO } from "date-fns";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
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
  dialogBodyClass,
  dialogFooterClass,
  touchInputClass,
  wideDialogClass,
} from "@/app/dashboard/components/form-primitives";
import {
  createSaleSchema,
  type CreateSaleFormValues,
} from "@/lib/schemas/sales.schemas";
import { useCreateSale, useBuyers } from "@/lib/hooks/useSales";
import { useStockItems } from "@/lib/hooks/useInventory";

import {
  CATEGORY_LABEL,
  METHOD_LABEL,
  UNIT_LABEL,
  formatMoney,
  todayISO,
} from "@/utils/sales.utils";
import { SaleCategory, SalePaymentMethod, SaleUnit } from "@/types/sales";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

const emptyLine = () => ({
  description: "",
  quantity: 1,
  unit: SaleUnit.UNIT,
  unitPrice: 0,
  stockItemId: null,
});

export function CreateSaleDialog({ open, onOpenChange, farmId }: Props) {
  const mutation = useCreateSale(farmId);
  const buyersQuery = useBuyers(farmId, { limit: 200, offset: 0 });
  const itemsQuery = useStockItems(farmId);
  const stockItems = (itemsQuery.data ?? []).filter((i) => i.isActive);
  const [serverError, setServerError] = useState("");

  const form = useForm<CreateSaleFormValues>({
    resolver: zodResolver(createSaleSchema),
    mode: "onTouched",
    defaultValues: {
      saleDate: todayISO(),
      category: SaleCategory.EGGS,
      buyerId: null,
      dueDate: "",
      receiptNumber: "",
      notes: "",
      lines: [emptyLine()],
      paymentStatus: "paid",
      paymentMethod: SalePaymentMethod.CASH,
    },
  });

  const { register, control, handleSubmit, setValue, reset, formState } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "lines",
  });

  const lines = useWatch({ control, name: "lines" }) ?? [];
  const paymentStatus = useWatch({ control, name: "paymentStatus" });
  const total = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
    0,
  );
  const amountPaid = useWatch({ control, name: "paymentAmount" });
  const buyerId = useWatch({ control, name: "buyerId" });
  const saleDate = useWatch({ control, name: "saleDate" });
  // Same payload = same request id, so a retry can't record the sale twice.
  const request = useRef<{ body: string; id: string } | null>(null);
  const owes = paymentStatus !== "paid";

  useEffect(() => {
    if (!open) {
      reset({
        saleDate: todayISO(),
        category: SaleCategory.EGGS,
        buyerId: null,
        dueDate: "",
        receiptNumber: "",
        notes: "",
        lines: [emptyLine()],
        paymentStatus: "paid",
        paymentMethod: SalePaymentMethod.CASH,
      });
      setServerError("");
      request.current = null;
    }
  }, [open, reset]);

  useEffect(() => {
    // Keep the chosen method when switching between paid and part paid.
    if (paymentStatus === "unpaid") setValue("paymentMethod", undefined);
    else if (!form.getValues("paymentMethod"))
      setValue("paymentMethod", SalePaymentMethod.CASH);
    if (paymentStatus !== "part") setValue("paymentAmount", undefined);
  }, [paymentStatus, setValue, form]);

  const buyers = buyersQuery.data?.items ?? [];

  const onSubmit = handleSubmit(
    (values) => {
      setServerError("");
      const payment =
        values.paymentStatus === "unpaid"
          ? undefined
          : {
              method: values.paymentMethod as SalePaymentMethod,
              ...(values.paymentStatus === "part"
                ? { amount: values.paymentAmount }
                : {}),
              ...(values.paymentReference
                ? { reference: values.paymentReference }
                : {}),
            };

      const body = {
          saleDate: values.saleDate,
          category: values.category,
          buyerId: values.buyerId ?? undefined,
          dueDate: values.dueDate || undefined,
          receiptNumber: values.receiptNumber || undefined,
          notes: values.notes || undefined,
          lines: values.lines.map((line) => ({
            description: line.description.trim(),
            quantity: line.quantity,
            unit: line.unit,
            unitPrice: line.unitPrice,
            stockItemId: line.stockItemId ?? undefined,
          })),
          expectedTotal: Math.round(total * 100) / 100,
          payment,
      };
      const key = JSON.stringify(body);
      if (request.current?.body !== key)
        request.current = { body: key, id: crypto.randomUUID() };

      mutation.mutate(
        { ...body, clientRequestId: request.current.id },
        {
          onSuccess: () => {
            toast.success("Sale recorded");
            reset();
            setServerError("");
            onOpenChange(false);
          },
          onError: (error) => {
            setServerError(
              error instanceof Error
                ? error.message
                : "Unable to record sale. Please try again.",
            );
          },
        },
      );
    },
    () => {
      toast.error("Check the highlighted fields before recording the sale.");
    },
  );

  const paid =
    paymentStatus === "paid"
      ? total
      : paymentStatus === "part"
        ? Number(amountPaid) || 0
        : 0;
  const balance = Math.max(total - paid, 0);
  const buyer = buyers.find((b) => b.id === buyerId);
  const errors = formState.errors;
  const lineLabel = "mb-1.5 block text-caption text-foreground-muted";
  const money = "text-right tabular-nums";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(wideDialogClass, "sm:max-w-2xl lg:max-w-5xl")}
        onInteractOutside={(e) => formState.isDirty && e.preventDefault()}
      >
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle className="text-xl tracking-tight">Record sale</DialogTitle>
          <DialogDescription>
            Add what you sold and how it was paid.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className={cn(dialogBodyClass, "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]")}>
            <div className="min-w-0 space-y-8">
              {serverError && (
                <div role="alert" className="flex gap-2 rounded-lg bg-danger-bg p-3 text-sm text-danger">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  {serverError}
                </div>
              )}

              <section className="grid gap-3 sm:grid-cols-3">
                <FormField label="Sale date" error={errors.saleDate?.message}>
                  <Input type="date" className={touchInputClass} {...register("saleDate")} />
                </FormField>
                <FormField label="Category">
                  <Controller control={control} name="category" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={cn(touchInputClass, "w-full")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.values(SaleCategory).map((c) => (
                          <SelectItem key={c} value={c}>{CATEGORY_LABEL[c]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )} />
                </FormField>
                <FormField label="Buyer" error={errors.buyerId?.message}>
                  <Controller control={control} name="buyerId" render={({ field }) => (
                    <Select value={field.value ?? "__none__"} onValueChange={(v) => field.onChange(v === "__none__" ? null : v)}>
                      <SelectTrigger className={cn(touchInputClass, "w-full")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Walk-in customer</SelectItem>
                        {buyers.map((b) => (
                          <SelectItem key={b.id} value={b.id}>{b.name} · {b.phoneNumber}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )} />
                </FormField>
              </section>

              <section className="space-y-3">
                <h3 className="text-base">Items sold</h3>
                {fields.map((field, index) => {
                  const err = errors.lines?.[index];
                  const line = lines[index];
                  return (
                    <div key={field.id} className="card grid grid-cols-6 gap-3 p-3 sm:p-4">
                      <div className="col-span-6 sm:col-span-4">
                        <label className={lineLabel}>Description</label>
                        <Input placeholder="e.g. Medium eggs" className={touchInputClass} aria-invalid={!!err?.description} {...register(`lines.${index}.description`)} />
                        {err?.description && <p className="mt-1 text-xs text-danger">{err.description.message}</p>}
                      </div>
                      <div className="col-span-6 sm:col-span-2">
                        <label className={lineLabel}>From stock (optional)</label>
                        <Controller control={control} name={`lines.${index}.stockItemId`} render={({ field: f }) => (
                          <Select
                            value={f.value ?? "__none__"}
                            onValueChange={(v) => {
                              f.onChange(v === "__none__" ? null : v);
                              const item = stockItems.find((i) => i.id === v);
                              if (item && !form.getValues(`lines.${index}.description`))
                                setValue(`lines.${index}.description`, item.name, { shouldValidate: true });
                            }}
                          >
                            <SelectTrigger className={cn(touchInputClass, "w-full")}><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">Not linked</SelectItem>
                              {stockItems.map((i) => (
                                <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )} />
                      </div>
                      <div className="col-span-2">
                        <label className={lineLabel}>Quantity</label>
                        <Input type="number" inputMode="decimal" step="0.001" min="0.001" onFocus={(e) => e.target.select()} className={cn(touchInputClass, money)} aria-invalid={!!err?.quantity} {...register(`lines.${index}.quantity`, { valueAsNumber: true })} />
                        {err?.quantity && <p className="mt-1 text-xs text-danger">{err.quantity.message}</p>}
                      </div>
                      <div className="col-span-2">
                        <label className={lineLabel}>Unit</label>
                        <Controller control={control} name={`lines.${index}.unit`} render={({ field: f }) => (
                          <Select value={f.value} onValueChange={f.onChange}>
                            <SelectTrigger className={cn(touchInputClass, "w-full")}><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {Object.values(SaleUnit).map((u) => (
                                <SelectItem key={u} value={u}>{UNIT_LABEL[u]}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )} />
                      </div>
                      <div className="col-span-2">
                        <label className={lineLabel}>Unit price</label>
                        <Input type="number" inputMode="decimal" step="0.01" min="0.01" onFocus={(e) => e.target.select()} className={cn(touchInputClass, money)} aria-invalid={!!err?.unitPrice} {...register(`lines.${index}.unitPrice`, { valueAsNumber: true })} />
                        {err?.unitPrice && <p className="mt-1 text-xs text-danger">{err.unitPrice.message}</p>}
                      </div>
                      <div className="col-span-6 flex items-center justify-between border-t border-border-subtle pt-2">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatMoney((Number(line?.quantity) || 0) * (Number(line?.unitPrice) || 0))}
                        </span>
                        {fields.length > 1 && (
                          <Button type="button" variant="ghost" size="sm" className="text-danger" onClick={() => remove(index)}>
                            <Trash2 className="size-4" /> Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {errors.lines?.message && <p className="text-xs text-danger">{errors.lines.message}</p>}
                <Button type="button" variant="outline" className="h-11 w-full border-dashed" onClick={() => append(emptyLine())}>
                  <Plus className="size-4" /> Add another item
                </Button>
                <p className="text-caption text-foreground-subtle">
                  Items linked to stock can be deducted by Dispatch when goods leave.
                </p>
              </section>

              <section className="space-y-3">
                <h3 className="text-base">Payment</h3>
                <Controller control={control} name="paymentStatus" render={({ field }) => (
                  <div className="segmented grid w-full grid-cols-3" role="group" aria-label="Payment status">
                    {([["paid", "Paid in full"], ["part", "Part paid"], ["unpaid", "On credit"]] as const).map(([v, label]) => (
                      <button key={v} type="button" className="segmented-item h-10" aria-pressed={field.value === v} onClick={() => field.onChange(v)}>{label}</button>
                    ))}
                  </div>
                )} />

                {paymentStatus !== "unpaid" && (
                  <Controller control={control} name="paymentMethod" render={({ field }) => (
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Payment method">
                      {Object.values(SalePaymentMethod).map((m) => (
                        <Button key={m} type="button" variant="outline" aria-pressed={field.value === m} className="h-10 aria-pressed:ring-2 aria-pressed:ring-ring" onClick={() => field.onChange(m)}>
                          {METHOD_LABEL[m]}
                        </Button>
                      ))}
                    </div>
                  )} />
                )}
                {errors.paymentMethod && <p className="text-xs text-danger">{errors.paymentMethod.message}</p>}

                <div className="grid gap-3 sm:grid-cols-2">
                  {paymentStatus === "part" && (
                    <FormField label="Amount paid" error={errors.paymentAmount?.message}>
                      <Input type="number" inputMode="decimal" step="0.01" min="0" className={cn(touchInputClass, money)} {...register("paymentAmount", { valueAsNumber: true })} />
                    </FormField>
                  )}
                  {paymentStatus !== "unpaid" && (
                    <FormField label="Reference (optional)">
                      <Input className={touchInputClass} placeholder="M-Pesa code or bank ref" {...register("paymentReference")} />
                    </FormField>
                  )}
                  {owes && (
                    <div>
                      <FormField label="Due date" error={errors.dueDate?.message}>
                        <Input type="date" className={touchInputClass} {...register("dueDate")} />
                      </FormField>
                      <div className="mt-2 flex gap-2">
                        {[7, 14, 30].map((d) => (
                          <Button key={d} type="button" variant="outline" size="sm" disabled={!saleDate}
                            onClick={() => setValue("dueDate", format(addDays(parseISO(saleDate), d), "yyyy-MM-dd"), { shouldDirty: true, shouldValidate: true })}>
                            {d} days
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="grid gap-3">
                <FormField label="Receipt number (optional)">
                  <Input className={touchInputClass} placeholder="Leave blank to number automatically" {...register("receiptNumber")} />
                </FormField>
                <FormField label="Notes (optional)">
                  <Textarea rows={2} maxLength={1000} {...register("notes")} />
                </FormField>
              </section>
            </div>

            <aside aria-label="Sale summary" className="receipt lg:sticky lg:top-0">
              <p className="text-label">{buyer?.name ?? "Walk-in customer"}</p>
              <p className="text-caption text-foreground-subtle">
                {saleDate ? format(parseISO(saleDate), "EEE, d MMM yyyy") : "No date"}
              </p>
              <ul className="my-4 space-y-2 border-y border-dashed border-border-strong py-3 text-sm">
                {lines.map((l, i) => (
                  <li key={fields[i]?.id ?? i} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate text-foreground-muted">
                      {Number(l.quantity) || 0} × {l.description || "Item"}
                    </span>
                    <span className="tabular-nums">{formatMoney((Number(l.quantity) || 0) * (Number(l.unitPrice) || 0))}</span>
                  </li>
                ))}
              </ul>
              <p className="text-caption text-foreground-muted">Total</p>
              <p className="text-kpi break-words tabular-nums">{formatMoney(total)}</p>
              <dl className="mt-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-foreground-muted">Paid now</dt>
                  <dd className="tabular-nums">{formatMoney(paid)}</dd>
                </div>
                <div className={cn("flex justify-between rounded-md px-2 py-1.5 font-semibold", balance > 0 ? "bg-signal-soft text-signal-text" : "bg-success-bg text-success")}>
                  <dt>{balance > 0 ? "Still owed" : "Nothing owed"}</dt>
                  <dd className="tabular-nums">{formatMoney(balance)}</dd>
                </div>
              </dl>
              {paid > total && <p role="alert" className="mt-2 text-xs text-danger">Amount paid is more than the total.</p>}
              {balance > 0 && !buyerId && <p className="mt-2 text-xs text-foreground-muted">Choose a buyer so you know who owes this.</p>}
            </aside>
          </div>

          <DialogFooter className={dialogFooterClass}>
            <Button type="button" variant="outline" className="h-11 sm:h-10" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 min-w-44 sm:h-10" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
              {mutation.isPending ? "Recording…" : total > 0 ? `Record sale · ${formatMoney(total)}` : "Record sale"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}