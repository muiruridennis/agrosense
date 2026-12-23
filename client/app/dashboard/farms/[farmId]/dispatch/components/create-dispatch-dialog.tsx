// …/dispatch/components/create-dispatch-dialog.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  dialogBodyClass,
  dialogFooterClass,
  touchInputClass,
  wideDialogClass,
} from "@/app/dashboard/components/form-primitives";
import {
  createDispatchSchema,
  type CreateDispatchFormValues,
} from "@/lib/schemas/dispatch.schemas";
import { useCreateDispatch, useUpdateDispatch } from "@/lib/hooks/useDispatch";
import { useSales, useSale } from "@/lib/hooks/useSales";
import { useStockItems } from "@/lib/hooks/useInventory";
import { cn } from "@/lib/utils";
import { DispatchPurpose, type DispatchView } from "@/types/dispatch";
import { PURPOSE_LABEL, formatQty, todayISO } from "@/utils/dispatch.utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  onCreated?: (dispatchId: string) => void;
  /** Pass a draft to edit it. */
  dispatch?: DispatchView;
}

const TOL = 0.0005;
const stockRow = () => ({ stockItemId: "", quantity: 0, notes: "" });
const defaults = (): CreateDispatchFormValues => ({
  dispatchDate: todayISO(),
  purpose: DispatchPurpose.SAMPLE,
  saleId: null,
  recipientName: "",
  recipientPhone: "",
  destinationLocation: "",
  notes: "",
  saleLines: undefined,
  stockLines: [stockRow()],
});

const fromDraft = (d: DispatchView): CreateDispatchFormValues => {
  const forSale = d.purpose === DispatchPurpose.SALE;
  return {
    dispatchDate: d.dispatchDate,
    purpose: d.purpose,
    saleId: d.saleId,
    recipientName: d.recipientName ?? "",
    recipientPhone: d.recipientPhone ?? "",
    destinationLocation: d.destinationLocation ?? "",
    notes: d.notes ?? "",
    saleLines: forSale ? [] : undefined,
    stockLines: forSale
      ? undefined
      : (d.lines ?? []).map((l) => ({
          stockItemId: l.stockItemId,
          quantity: l.quantity,
          notes: l.notes ?? "",
        })),
  };
};

export function CreateDispatchDialog({
  open,
  onOpenChange,
  farmId,
  onCreated,
  dispatch,
}: Props) {
  const create = useCreateDispatch(farmId);
  const update = useUpdateDispatch(farmId, dispatch?.id ?? "");
  const saving = create.isPending || update.isPending;
  const [search, setSearch] = useState("");
  const [serverError, setServerError] = useState("");
  const form = useForm<CreateDispatchFormValues>({
    resolver: zodResolver(createDispatchSchema),
    defaultValues: defaults(),
  });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    setError,
    formState,
  } = form;
  const { errors } = formState;
  const values = useWatch({ control });
  const isSale = values.purpose === DispatchPurpose.SALE;
  const saleId = values.saleId ?? "";

  const salesQuery = useSales(farmId, {
    limit: 100,
    offset: 0,
    search: search || undefined,
  });
  const saleQuery = useSale(farmId, isSale ? saleId : "");
  const sale =
    isSale && saleQuery.data?.id === saleId ? saleQuery.data : undefined;
  const itemsQuery = useStockItems(farmId);
  const stockItems = (itemsQuery.data ?? []).filter((i) => i.isActive);
  const stockLines = useFieldArray({ control, name: "stockLines" });
  const saleLines = useFieldArray({ control, name: "saleLines" });

  const sentOn = (lineId: string) =>
    sale?.fulfilment?.lines.find((l) => l.lineId === lineId)?.dispatched ?? 0;
  const leftOn = (line: { id: string; quantity: number }) =>
    Math.max(0, line.quantity - sentOn(line.id));

  const prefilled = useRef("");
  const request = useRef<{ body: string; id: string } | null>(null);

  const choosePurpose = (p: DispatchPurpose) => {
    if (p === values.purpose) return;
    setValue("purpose", p, { shouldDirty: true });
    const toSale = p === DispatchPurpose.SALE;
    if (toSale === isSale) return; // keep typed lines between non-sale purposes
    setValue("saleId", null);
    setValue("saleLines", toSale ? [] : undefined);
    setValue("stockLines", toSale ? undefined : [stockRow()]);
    if (!toSale && getValues("recipientName") === prefilled.current)
      setValue("recipientName", "");
  };

  // Seed rows once per chosen sale, so a background refetch can't wipe edits.
  useEffect(() => {
    if (!sale) return;
    saleLines.replace(
      sale.lines.map((l) => {
        // The draft's own quantities win over "everything remaining".
        const saved =
          dispatch?.saleId === sale.id
            ? dispatch.lines?.find((x) => x.saleLineId === l.id)
            : undefined;
        const fallback = dispatch?.saleId === sale.id ? 0 : leftOn(l);
        return {
          saleLineId: l.id,
          saleQuantity: saved?.saleQuantity ?? fallback,
          notes: saved?.notes ?? "",
        };
      }),
    );
    // Follow the buyer, unless the name was typed by hand.
    const current = getValues("recipientName");
    if (!current || current === prefilled.current) {
      prefilled.current = sale.buyerName ?? "";
      setValue("recipientName", prefilled.current);
    }
  }, [sale?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setSearch("");
    setServerError("");
    prefilled.current = "";
    request.current = null;
    reset(open && dispatch ? fromDraft(dispatch) : defaults());
    // Not on refetch, which would wipe unsaved edits.
  }, [open, dispatch?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = handleSubmit((v) => {
    setServerError("");
    const forSale = v.purpose === DispatchPurpose.SALE;
    let lines;
    if (forSale) {
      if (!sale) return setError("saleId", { message: "Choose a sale" });
      const rows = v.saleLines ?? [];
      lines = rows
        .filter((r) => r.saleQuantity > 0)
        .map((r) => ({
          saleLineId: r.saleLineId,
          saleQuantity: r.saleQuantity,
          notes: r.notes || undefined,
        }));
      if (!lines.length)
        return setServerError("Enter a quantity on at least one line.");
    } else {
      lines = (v.stockLines ?? []).map((r) => ({
        stockItemId: r.stockItemId,
        quantity: r.quantity,
        notes: r.notes || undefined,
      }));
    }
    const body = {
      dispatchDate: v.dispatchDate,
      purpose: v.purpose,
      ...(forSale ? { saleId: v.saleId } : {}),
      recipientName: v.recipientName || undefined,
      recipientPhone: v.recipientPhone || undefined,
      destinationLocation: v.destinationLocation || undefined,
      notes: v.notes || undefined,
      lines,
    };
    const done = {
      onError: (e: Error) =>
        setServerError(e.message || "The draft wasn’t saved. Try again."),
    };
    if (dispatch) {
      // Send empty strings, so a cleared field is really cleared.
      update.mutate(
        {
          ...body,
          saleId: forSale ? v.saleId : null,
          recipientName: v.recipientName ?? "",
          recipientPhone: v.recipientPhone ?? "",
          destinationLocation: v.destinationLocation ?? "",
          notes: v.notes ?? "",
        },
        { ...done, onSuccess: () => onOpenChange(false) },
      );
      return;
    }
    const key = JSON.stringify(body);
    if (request.current?.body !== key)
      request.current = { body: key, id: crypto.randomUUID() };
    create.mutate(
      { ...body, clientRequestId: request.current.id },
      {
        ...done,
        onSuccess: (d) => {
          onOpenChange(false);
          onCreated?.(d.id);
        },
      },
    );
  });

  // Rows for the gate pass.
  const summary = isSale
    ? (sale?.lines ?? []).flatMap((l, i) => {
        const q = Number(values.saleLines?.[i]?.saleQuantity) || 0;
        return q > 0
          ? [{ name: l.description, qty: formatQty(q, l.unit) }]
          : [];
      })
    : (values.stockLines ?? []).flatMap((r) => {
        const item = stockItems.find((i) => i.id === r.stockItemId);
        const q = Number(r.quantity) || 0;
        return item && q > 0
          ? [{ name: item.name, qty: `${q} ${item.unit}` }]
          : [];
      });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(wideDialogClass, "sm:max-w-2xl lg:max-w-5xl")}
        onInteractOutside={(e) => formState.isDirty && e.preventDefault()}
      >
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle className="text-xl tracking-tight">
            {dispatch ? `Edit ${dispatch.dispatchNumber}` : "New dispatch"}
          </DialogTitle>
          <DialogDescription>Goods leaving the farm.</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div
            className={cn(
              dialogBodyClass,
              "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]",
            )}
          >
            <div className="min-w-0 space-y-8">
              {serverError && (
                <p
                  role="alert"
                  className="rounded-lg bg-danger-bg p-3 text-sm text-danger"
                >
                  {serverError}
                </p>
              )}

              <section className="space-y-3">
                <h3 className="text-base">Why is it leaving?</h3>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Purpose"
                >
                  {Object.values(DispatchPurpose).map((p) => (
                    <Button
                      key={p}
                      type="button"
                      variant="outline"
                      aria-pressed={values.purpose === p}
                      className="h-10 aria-pressed:bg-primary-soft aria-pressed:ring-2 aria-pressed:ring-ring"
                      onClick={() => choosePurpose(p)}
                    >
                      {PURPOSE_LABEL[p]}
                    </Button>
                  ))}
                </div>
                <FormField
                  label="Dispatch date"
                  error={errors.dispatchDate?.message}
                >
                  <Input
                    type="date"
                    className={cn(touchInputClass, "sm:max-w-52")}
                    {...register("dispatchDate")}
                  />
                </FormField>
              </section>

              {isSale ? (
                <section className="space-y-3">
                  <h3 className="text-base">
                    {saleId ? "What’s going out" : "Which sale?"}
                  </h3>
                  {!saleId ? (
                    <>
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-foreground-subtle" />
                        <Input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" && e.preventDefault()
                          }
                          placeholder="Search receipt or buyer"
                          aria-label="Search sales"
                          className={cn(touchInputClass, "pl-9")}
                        />
                      </div>
                      <ul className="card max-h-64 divide-y divide-border-subtle overflow-y-auto">
                        {(salesQuery.data?.items ?? []).map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="flex w-full justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-background-subtle"
                              onClick={() =>
                                setValue("saleId", s.id, {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                })
                              }
                            >
                              <span className="font-medium">
                                {s.buyerName ?? "Walk-in"}
                              </span>
                              <span className="text-foreground-subtle">
                                {s.receiptNumber ?? s.saleDate}
                              </span>
                            </button>
                          </li>
                        ))}
                        {!salesQuery.data?.items.length && (
                          <li className="p-4 text-sm text-foreground-muted">
                            {salesQuery.isLoading
                              ? "Loading sales…"
                              : "No sales found."}
                          </li>
                        )}
                      </ul>
                      {errors.saleId && (
                        <p className="text-xs text-danger">
                          {errors.saleId.message}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2 text-sm">
                        <span>
                          {sale
                            ? `${sale.buyerName ?? "Walk-in"} · ${sale.receiptNumber ?? sale.saleDate}`
                            : saleQuery.isError
                              ? "This sale didn’t load."
                              : "Loading the sale…"}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setValue("saleId", null);
                            setValue("saleLines", []);
                          }}
                        >
                          Change sale
                        </Button>
                      </div>
                      {sale?.lines.map((l, i) => {
                        if (!saleLines.fields[i]) return null;
                        const sent = sentOn(l.id);
                        const left = leftOn(l);
                        const now =
                          Number(values.saleLines?.[i]?.saleQuantity) || 0;
                        const pct = (n: number) =>
                          `${l.quantity ? Math.min(100, (n / l.quantity) * 100) : 0}%`;
                        const err =
                          errors.saleLines?.[i]?.saleQuantity?.message;
                        return (
                          <div key={l.id} className="card space-y-3 p-4">
                            <div className="flex justify-between gap-3">
                              <p className="text-sm font-semibold">
                                {l.description}
                              </p>
                              <p className="text-sm text-foreground-muted">
                                {left <= TOL
                                  ? "Fully dispatched"
                                  : `${formatQty(left, l.unit)} remaining`}
                              </p>
                            </div>
                            <div
                              aria-hidden
                              className="flex h-2.5 overflow-hidden rounded-full bg-muted"
                            >
                              <div
                                className="bg-success"
                                style={{ width: pct(sent) }}
                              />
                              <div
                                className={cn(
                                  "transition-all",
                                  now > left + TOL ? "bg-warning" : "bg-signal",
                                )}
                                style={{ width: pct(Math.min(now, left)) }}
                              />
                            </div>
                            <p className="text-caption text-foreground-subtle">
                              Sold {formatQty(l.quantity, l.unit)} · already
                              sent {formatQty(sent, l.unit)}
                            </p>
                            {
                              <div className="grid gap-2 sm:grid-cols-2">
                                <Input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.001"
                                  min="0"
                                  aria-label={`Quantity of ${l.description} to send, in ${l.unit}`}
                                  aria-invalid={!!err}
                                  onFocus={(e) => e.target.select()}
                                  className={cn(
                                    touchInputClass,
                                    "tabular-nums",
                                  )}
                                  {...register(`saleLines.${i}.saleQuantity`, {
                                    setValueAs: (x) => Number(x) || 0,
                                  })}
                                />
                                <Input
                                  placeholder="Note (optional)"
                                  className={touchInputClass}
                                  {...register(`saleLines.${i}.notes`)}
                                />
                              </div>
                            }
                            {now > left + TOL && (
                              <p className="text-xs text-warning">
                                More than remains. A manager must authorize this
                                before release.
                              </p>
                            )}
                            {err && (
                              <p className="text-xs text-danger">{err}</p>
                            )}
                          </div>
                        );
                      })}
                    </>
                  )}
                </section>
              ) : (
                <section className="space-y-3">
                  <h3 className="text-base">What’s going out</h3>
                  {stockLines.fields.map((field, i) => {
                    const err = errors.stockLines?.[i];
                    const item = stockItems.find(
                      (s) => s.id === values.stockLines?.[i]?.stockItemId,
                    );
                    return (
                      <div
                        key={field.id}
                        className="card grid grid-cols-6 gap-3 p-4"
                      >
                        <div className="col-span-6 sm:col-span-4">
                          <FormField
                            label="Stock item"
                            error={err?.stockItemId?.message}
                          >
                            <Controller
                              control={control}
                              name={`stockLines.${i}.stockItemId`}
                              render={({ field: f }) => (
                                <Select
                                  value={f.value}
                                  onValueChange={f.onChange}
                                >
                                  <SelectTrigger
                                    className={cn(touchInputClass, "w-full")}
                                  >
                                    <SelectValue placeholder="Choose an item" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {stockItems.map((s) => (
                                      <SelectItem
                                        key={s.id}
                                        value={s.id}
                                        disabled={
                                          s.id !== f.value &&
                                          values.stockLines?.some(
                                            (r) => r.stockItemId === s.id,
                                          )
                                        }
                                      >
                                        {s.name} ({s.unit})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </FormField>
                        </div>
                        <div className="col-span-6 sm:col-span-2">
                          <FormField
                            label={
                              item ? `Quantity (${item.unit})` : "Quantity"
                            }
                            error={err?.quantity?.message}
                          >
                            <Input
                              type="number"
                              inputMode="decimal"
                              step="0.001"
                              min="0"
                              onFocus={(e) => e.target.select()}
                              className={cn(touchInputClass, "tabular-nums")}
                              {...register(`stockLines.${i}.quantity`, {
                                valueAsNumber: true,
                              })}
                            />
                          </FormField>
                        </div>
                        <Input
                          placeholder="Note (optional)"
                          className={cn(touchInputClass, "col-span-5")}
                          {...register(`stockLines.${i}.notes`)}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove line"
                          className="self-center text-danger"
                          disabled={stockLines.fields.length === 1}
                          onClick={() => stockLines.remove(i)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full border-dashed"
                    onClick={() => stockLines.append(stockRow())}
                  >
                    <Plus className="size-4" /> Add another item
                  </Button>
                </section>
              )}

              <section className="grid gap-3 sm:grid-cols-2">
                <h3 className="text-base sm:col-span-2">Who’s receiving it?</h3>
                <FormField label="Name" error={errors.recipientName?.message}>
                  <Input
                    className={touchInputClass}
                    maxLength={150}
                    {...register("recipientName")}
                  />
                </FormField>
                <FormField label="Phone (optional)">
                  <Input
                    type="tel"
                    className={touchInputClass}
                    maxLength={30}
                    {...register("recipientPhone")}
                  />
                </FormField>
                <FormField label="Destination (optional)">
                  <Input
                    className={touchInputClass}
                    maxLength={255}
                    {...register("destinationLocation")}
                  />
                </FormField>
                <FormField label="Notes (optional)">
                  <Textarea rows={2} maxLength={1000} {...register("notes")} />
                </FormField>
              </section>
            </div>

            <aside
              aria-label="Dispatch summary"
              className="receipt lg:sticky lg:top-0"
            >
              <p className="text-caption text-foreground-muted">
                Gate pass · draft
              </p>
              <p className="text-title mt-1 break-words">
                {values.recipientName || "No recipient yet"}
              </p>
              <p className="text-sm text-foreground-muted">
                {values.destinationLocation}
              </p>
              <ul className="my-4 space-y-2 border-y border-dashed border-border-strong py-3 text-sm">
                {summary.map((r, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate">{r.name}</span>
                    <span className="font-semibold tabular-nums">{r.qty}</span>
                  </li>
                ))}
                {!summary.length && (
                  <li className="text-foreground-subtle">Nothing added yet</li>
                )}
              </ul>
              <p className="rounded-md bg-muted p-2 text-xs text-foreground-muted">
                Stock stays in the store until this dispatch is released.
              </p>
            </aside>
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
              className="h-11 min-w-36 sm:h-10"
              disabled={saving}
            >
              {saving ? "Saving…" : dispatch ? "Save changes" : "Save draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
