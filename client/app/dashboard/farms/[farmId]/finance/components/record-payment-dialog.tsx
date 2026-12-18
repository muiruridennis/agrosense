"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowDownLeft, ArrowUpRight, Search, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRecordPayment, useUnpaidEntries } from "@/lib/hooks/useFinance";
import {
  formatDate,
  formatMoney,
  PAYMENT_METHOD_LABEL,
} from "@/utils/finance.utils";
import { PaymentMethod } from "@/types/finance";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";

const schema = z.object({
  amount: z.number().positive("Amount must be greater than zero"),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  method: z.nativeEnum(PaymentMethod),
  reference: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  /** Preselect an entry (for opening from a cost/revenue detail page). */
  preselectedEntryId?: string;
  preselectedDirection?: "cost" | "revenue";
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  farmId,
  preselectedEntryId,
  preselectedDirection,
}: Props) {
  // If both preselected, skip the direction toggle
  const isLocked = !!preselectedEntryId && !!preselectedDirection;

  const [direction, setDirection] = useState<"cost" | "revenue">(
    preselectedDirection ?? "cost",
  );
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(
    preselectedEntryId ?? null,
  );
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(!preselectedEntryId);

  const unpaidQuery = useUnpaidEntries(farmId, direction, !!farmId && open);
  const mutation = useRecordPayment(farmId);

  const today = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }, []);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: 0,
      paidDate: today,
      method: PaymentMethod.CASH,
      reference: "",
      notes: "",
    },
  });

  const { register, control, handleSubmit, reset, setValue, watch, formState } =
    form;

  const entries = unpaidQuery.data ?? [];

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedEntryId),
    [entries, selectedEntryId],
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.description.toLowerCase().includes(q) ||
        (e.counterparty ?? "").toLowerCase().includes(q) ||
        (e.documentNumber ?? "").toLowerCase().includes(q),
    );
  }, [entries, search]);

  // When an entry is picked, default amount to its outstanding
  useEffect(() => {
    if (selectedEntry) {
      setValue("amount", selectedEntry.outstanding);
    }
  }, [selectedEntry, setValue]);

  // Reset on close
  useEffect(() => {
    if (!open) {
      reset();
      setSelectedEntryId(preselectedEntryId ?? null);
      setPickerOpen(!preselectedEntryId);
      setSearch("");
    }
  }, [open, reset, preselectedEntryId]);

  const onSubmit = handleSubmit((v) => {
    if (!selectedEntryId) return;
    mutation.mutate(
      {
        [direction === "cost" ? "costEntryId" : "revenueEntryId"]:
          selectedEntryId,
        amount: v.amount,
        paidDate: v.paidDate,
        method: v.method,
        reference: v.reference || undefined,
        notes: v.notes || undefined,
      } as any,
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      },
    );
  });

  const amountExceeds =
    selectedEntry !== undefined && watch("amount") > selectedEntry.outstanding;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            {direction === "cost"
              ? "Pay a supplier or record an outgoing payment."
              : "Record money received from a customer."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            {/* Direction toggle — hidden if preselected */}
            {!isLocked && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDirection("cost");
                    setSelectedEntryId(null);
                    setSearch("");
                    setPickerOpen(true);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md border py-2.5 text-sm font-medium transition-colors ${
                    direction === "cost"
                      ? "border-danger bg-danger-bg text-danger"
                      : "border-border text-foreground-muted hover:bg-background-subtle"
                  }`}
                >
                  <ArrowUpRight className="size-4" />
                  Pay a cost
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirection("revenue");
                    setSelectedEntryId(null);
                    setSearch("");
                    setPickerOpen(true);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md border py-2.5 text-sm font-medium transition-colors ${
                    direction === "revenue"
                      ? "border-success bg-success-bg text-success"
                      : "border-border text-foreground-muted hover:bg-background-subtle"
                  }`}
                >
                  <ArrowDownLeft className="size-4" />
                  Receive revenue
                </button>
              </div>
            )}

            {/* Entry picker */}
            {pickerOpen && !selectedEntry && (
              <FormSection title="Which entry?" columns={1}>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by description, supplier, invoice..."
                    className="h-10 pl-9"
                    autoFocus
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-foreground-subtle hover:bg-background-subtle"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                {unpaidQuery.isLoading && (
                  <p className="py-6 text-center text-sm text-foreground-subtle">
                    Loading entries...
                  </p>
                )}

                {!unpaidQuery.isLoading && filteredEntries.length === 0 && (
                  <p className="py-6 text-center text-sm text-foreground-subtle">
                    {search
                      ? "No matching entries."
                      : `No unpaid ${direction === "cost" ? "costs" : "revenue"} to record a payment against.`}
                  </p>
                )}

                {!unpaidQuery.isLoading && filteredEntries.length > 0 && (
                  <div className="max-h-[260px] space-y-1 overflow-y-auto rounded-md border border-border p-1">
                    {filteredEntries.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          setSelectedEntryId(e.id);
                          setPickerOpen(false);
                        }}
                        className="w-full rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-background-subtle"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                              {e.description}
                            </p>
                            <p className="truncate text-xs text-foreground-subtle">
                              {formatDate(e.entryDate)}
                              {e.counterparty ? ` · ${e.counterparty}` : ""}
                              {e.documentNumber ? ` · ${e.documentNumber}` : ""}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-semibold tabular-nums">
                              {formatMoney(e.outstanding)}
                            </p>
                            <p className="text-[10px] text-foreground-subtle">
                              of {formatMoney(e.totalAmount)}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </FormSection>
            )}

            {/* Selected entry summary */}
            {selectedEntry && (
              <div className="rounded-md border border-border bg-background-subtle p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={
                          direction === "cost"
                            ? "rounded-full border-transparent bg-danger-bg text-danger text-[10px]"
                            : "rounded-full border-transparent bg-success-bg text-success text-[10px]"
                        }
                      >
                        {direction === "cost" ? "Cost" : "Revenue"}
                      </Badge>
                      <p className="truncate text-sm font-medium">
                        {selectedEntry.description}
                      </p>
                    </div>
                    <p className="mt-1 truncate text-xs text-foreground-subtle">
                      {formatDate(selectedEntry.entryDate)}
                      {selectedEntry.counterparty
                        ? ` · ${selectedEntry.counterparty}`
                        : ""}
                    </p>
                  </div>
                  {!isLocked && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedEntryId(null);
                        setPickerOpen(true);
                      }}
                      className="h-7 shrink-0 text-xs"
                    >
                      Change
                    </Button>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-xs">
                  <div>
                    <p className="text-foreground-subtle">Total</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatMoney(selectedEntry.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-foreground-subtle">Paid</p>
                    <p className="mt-0.5 font-medium tabular-nums text-success">
                      {formatMoney(selectedEntry.amountPaid)}
                    </p>
                  </div>
                  <div>
                    <p className="text-foreground-subtle">Outstanding</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-danger">
                      {formatMoney(selectedEntry.outstanding)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Payment form — shown once an entry is selected */}
            {selectedEntry && (
              <>
                <FormSection title="Payment details" columns={2}>
                  <FormField
                    label="Amount"
                    error={formState.errors.amount?.message}
                  >
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max={selectedEntry.outstanding}
                      className={touchInputClass}
                      {...register("amount", { valueAsNumber: true })}
                    />
                    {amountExceeds && (
                      <p className="text-xs text-danger">
                        Exceeds outstanding (
                        {formatMoney(selectedEntry.outstanding)})
                      </p>
                    )}
                  </FormField>

                  <FormField
                    label="Paid date"
                    error={formState.errors.paidDate?.message}
                  >
                    <Input
                      type="date"
                      className={touchInputClass}
                      {...register("paidDate")}
                    />
                  </FormField>

                  <FormField label="Method">
                    <Controller
                      control={control}
                      name="method"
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

                  <FormField label="Reference (optional)">
                    <Input
                      {...register("reference")}
                      placeholder="M-Pesa code, bank ref"
                      className={touchInputClass}
                      maxLength={100}
                    />
                  </FormField>
                </FormSection>

                <FormSection title="Notes" columns={1}>
                  <FormField label="Notes (optional)" span="full">
                    <Textarea {...register("notes")} rows={2} maxLength={500} />
                  </FormField>
                </FormSection>
              </>
            )}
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
              disabled={!selectedEntry || amountExceeds || mutation.isPending}
            >
              {mutation.isPending ? "Recording..." : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
