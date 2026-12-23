"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  dialogBodyClass,
  dialogFooterClass,
  FormField,
  FormSection,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";
import { useStockItems } from "@/lib/hooks/useInventory";
import { useSaleBuyers, useSalesMutations } from "@/lib/hooks/useSales";
import {
  createSaleSchema,
  updateSaleSchema,
  type CreateSaleFormValues,
  type UpdateSaleFormValues,
} from "@/lib/schemas/sales.schemas";
import {
  SaleCategory,
  SalePaymentMethod,
  SaleUnit,
  type SaleView,
} from "@/types/sales";
import type { StockItem } from "@/types/inventory";

const CATEGORY_LABEL: Record<SaleCategory, string> = {
  eggs: "Eggs",
  broilers: "Broilers",
  breeding_stock: "Breeding stock",
  live_birds: "Live birds",
  milk: "Milk",
  calves: "Calves",
  culled_animals: "Culled animals",
  meat: "Meat",
  breeding_animals: "Breeding animals",
  wool: "Wool",
  crop: "Crop",
  maize: "Maize",
  beans: "Beans",
  vegetables: "Vegetables",
  byproducts: "By-products",
  misc: "Miscellaneous",
};

const UNIT_LABEL: Record<SaleUnit, string> = {
  tray: "Tray",
  egg: "Egg",
  bird: "Bird",
  kg: "kg",
  litre: "litre",
  bag: "Bag",
  unit: "Unit",
};

const METHOD_LABEL: Record<SalePaymentMethod, string> = {
  cash: "Cash",
  mpesa: "M-Pesa",
  bank: "Bank",
  other: "Other",
};

const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  sale?: SaleView | null;
  onSaved?: (sale: SaleView) => void;
}

export function SaleFormDialog({
  open,
  onOpenChange,
  farmId,
  sale,
  onSaved,
}: Props) {
  const isEdit = !!sale;
  const itemsQuery = useStockItems(farmId, undefined, false);
  const buyersQuery = useSaleBuyers(farmId);
  const mutations = useSalesMutations(farmId);
  const [showBuyerForm, setShowBuyerForm] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");

  const createForm = useForm<CreateSaleFormValues>({
    resolver: zodResolver(createSaleSchema),
    defaultValues: {
      saleDate: today(),
      category: SaleCategory.EGGS,
      lines: [
        {
          stockItemId: "",
          description: "",
          quantity: 1,
          unit: SaleUnit.TRAY,
          unitPrice: 0,
        },
      ],
      buyerId: "",
      dueDate: "",
      receiptNumber: "",
      notes: "",
      paymentStatus: "none",
      paymentMethod: undefined,
      paymentAmount: undefined,
      paidDate: "",
      paymentReference: "",
    },
  });
  const editForm = useForm<UpdateSaleFormValues>({
    resolver: zodResolver(updateSaleSchema),
  });

  const form = isEdit ? editForm : createForm;
  const lines = isEdit ? editForm.watch("lines") : createForm.watch("lines");
  const { fields, append, remove } = useFieldArray({
    control: form.control as never,
    name: "lines" as never,
  });

  useEffect(() => {
    if (!open) return;
    if (sale) {
      editForm.reset({
        saleDate: sale.saleDate,
        category: sale.category,
        lines: sale.lines.map((l) => ({
          id: l.id,
          stockItemId: l.stockItemId ?? "",
          description: l.description,
          quantity: l.quantity,
          unit: l.unit,
          unitPrice: l.unitPrice,
        })),
        dueDate: sale.dueDate ?? "",
        notes: sale.notes ?? "",
      });
    } else {
      createForm.reset({
        saleDate: today(),
        category: SaleCategory.EGGS,
        lines: [
          {
            stockItemId: "",
            description: "",
            quantity: 1,
            unit: SaleUnit.TRAY,
            unitPrice: 0,
          },
        ],
        buyerId: "",
        dueDate: "",
        receiptNumber: "",
        notes: "",
        paymentStatus: "none",
        paymentMethod: undefined,
        paymentAmount: undefined,
        paidDate: "",
        paymentReference: "",
      });
    }
  }, [open, sale, createForm, editForm]);

  const stockItems = (itemsQuery.data ?? []) as StockItem[];
  const buyers = buyersQuery.data ?? [];
  const paymentStatus = createForm.watch("paymentStatus");
  const total = useMemo(
    () =>
      (lines ?? []).reduce(
        (sum: number, l: { quantity?: number; unitPrice?: number }) =>
          sum + (Number(l?.quantity) || 0) * (Number(l?.unitPrice) || 0),
        0,
      ),
    [lines],
  );

  const addBuyer = async () => {
    if (!buyerName.trim() || !buyerPhone.trim()) return;
    const result = await mutations.createBuyer.mutateAsync({
      name: buyerName.trim(),
      phoneNumber: buyerPhone.trim(),
    });
    const buyer = result.data;
    createForm.setValue("buyerId", buyer.id);
    setBuyerName("");
    setBuyerPhone("");
    setShowBuyerForm(false);
  };

  const onCreate = async (values: CreateSaleFormValues) => {
    const totalCheck = values.lines.reduce(
      (sum: number, l: { quantity: number; unitPrice: number }) =>
        sum + l.quantity * l.unitPrice,
      0,
    );
    let payment: CreateSaleFormValues["paymentStatus"] extends never
      ? never
      :
          | {
              method: SalePaymentMethod;
              amount?: number;
              paidDate?: string;
              reference?: string;
            }
          | undefined;
    if (values.paymentStatus !== "none" && values.paymentMethod) {
      payment = {
        method: values.paymentMethod,
        ...(values.paymentStatus === "part" && values.paymentAmount
          ? { amount: values.paymentAmount }
          : {}),
        ...(values.paidDate ? { paidDate: values.paidDate } : {}),
        ...(values.paymentReference
          ? { reference: values.paymentReference }
          : {}),
      };
    }
    const result = await mutations.create.mutateAsync({
      saleDate: values.saleDate,
      category: values.category,
      lines: values.lines,
      buyerId: values.buyerId || undefined,
      dueDate: values.dueDate || undefined,
      receiptNumber: values.receiptNumber || undefined,
      notes: values.notes || undefined,
      expectedTotal: Math.round(totalCheck * 100) / 100,
      payment,
      clientRequestId: crypto.randomUUID(),
    });
    onSaved?.(result.data);
    onOpenChange(false);
  };

  const onUpdate = async (values: UpdateSaleFormValues) => {
    if (!sale) return;
    const result = await mutations.update.mutateAsync({
      saleId: sale.id,
      input: {
        saleDate: values.saleDate,
        category: values.category,
        lines: values.lines,
        dueDate: values.dueDate || null,
        notes: values.notes || undefined,
        expectedTotal:
          Math.round(
            values.lines.reduce(
              (sum: number, l: { quantity: number; unitPrice: number }) =>
                sum + l.quantity * l.unitPrice,
              0,
            ) * 100,
          ) / 100,
      },
    });
    onSaved?.(result.data);
    onOpenChange(false);
  };

  const canSubmit = isEdit ? !sale?.termsLocked : true;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>{isEdit ? "Edit sale" : "Record sale"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Change editable commercial terms and sale lines."
              : "Record what was sold, optional payment now, and credit terms."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={
            isEdit
              ? editForm.handleSubmit(onUpdate)
              : createForm.handleSubmit(onCreate)
          }
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            {isEdit ? (
              <>
                <FormSection title="Sale" columns={3}>
                  <FormField
                    label="Sale date"
                    error={editForm.formState.errors.saleDate?.message}
                  >
                    <Input
                      type="date"
                      max={today()}
                      className={touchInputClass}
                      {...editForm.register("saleDate")}
                    />
                  </FormField>
                  <FormField
                    label="Category"
                    error={editForm.formState.errors.category?.message}
                  >
                    <Controller
                      control={editForm.control}
                      name="category"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className={touchInputClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.values(SaleCategory).map((v) => (
                              <SelectItem key={v} value={v}>
                                {CATEGORY_LABEL[v]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                  <FormField
                    label="Due date"
                    error={editForm.formState.errors.dueDate?.message as string}
                  >
                    <Input
                      type="date"
                      className={touchInputClass}
                      {...editForm.register("dueDate", {
                        setValueAs: (v) => v || null,
                      })}
                    />
                  </FormField>
                </FormSection>
              </>
            ) : (
              <FormSection title="Sale" columns={3}>
                <FormField
                  label="Sale date"
                  error={createForm.formState.errors.saleDate?.message}
                >
                  <Input
                    type="date"
                    max={today()}
                    className={touchInputClass}
                    {...createForm.register("saleDate")}
                  />
                </FormField>
                <FormField
                  label="Category"
                  error={createForm.formState.errors.category?.message}
                >
                  <Controller
                    control={createForm.control}
                    name="category"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className={touchInputClass}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.values(SaleCategory).map((v) => (
                            <SelectItem key={v} value={v}>
                              {CATEGORY_LABEL[v]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>
                <FormField label="Receipt number (optional)">
                  <Input
                    placeholder="Automatic if blank"
                    className={touchInputClass}
                    {...createForm.register("receiptNumber")}
                  />
                </FormField>
              </FormSection>
            )}

            <FormSection title="Sale lines" columns={1}>
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(100px,.7fr)_minmax(90px,.5fr)_minmax(110px,.7fr)_40px]"
                  >
                    <FormField label="Inventory item">
                      {isEdit ? (
                        <Controller
                          control={editForm.control}
                          name={`lines.${index}.stockItemId`}
                          render={({ field: f }) => (
                            <Select
                              value={f.value || ""}
                              onValueChange={f.onChange}
                            >
                              <SelectTrigger className={touchInputClass}>
                                <SelectValue placeholder="Choose item" />
                              </SelectTrigger>
                              <SelectContent>
                                {stockItems.map((i) => (
                                  <SelectItem key={i.id} value={i.id}>
                                    {i.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      ) : (
                        <Controller
                          control={createForm.control}
                          name={`lines.${index}.stockItemId`}
                          render={({ field: f }) => (
                            <Select
                              value={f.value || ""}
                              onValueChange={(v) => {
                                f.onChange(v);
                                const item = stockItems.find((i) => i.id === v);
                                if (item)
                                  createForm.setValue(
                                    `lines.${index}.description`,
                                    item.name,
                                  );
                              }}
                            >
                              <SelectTrigger className={touchInputClass}>
                                <SelectValue placeholder="Choose item" />
                              </SelectTrigger>
                              <SelectContent>
                                {stockItems.map((i) => (
                                  <SelectItem key={i.id} value={i.id}>
                                    {i.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      )}
                    </FormField>
                    <FormField label="Description">
                      {isEdit ? (
                        <Input
                          className={touchInputClass}
                          {...editForm.register(`lines.${index}.description`)}
                        />
                      ) : (
                        <Input
                          className={touchInputClass}
                          {...createForm.register(`lines.${index}.description`)}
                        />
                      )}
                    </FormField>
                    <FormField label="Quantity">
                      {isEdit ? (
                        <Input
                          type="number"
                          step="0.001"
                          className={touchInputClass}
                          {...editForm.register(`lines.${index}.quantity`, {
                            valueAsNumber: true,
                          })}
                        />
                      ) : (
                        <Input
                          type="number"
                          step="0.001"
                          className={touchInputClass}
                          {...createForm.register(`lines.${index}.quantity`, {
                            valueAsNumber: true,
                          })}
                        />
                      )}
                    </FormField>
                    <FormField label="Unit / price">
                      {isEdit ? (
                        <div className="grid grid-cols-2 gap-2">
                          <Controller
                            control={editForm.control}
                            name={`lines.${index}.unit`}
                            render={({ field: f }) => (
                              <Select
                                value={f.value}
                                onValueChange={f.onChange}
                              >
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
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Price"
                            className={touchInputClass}
                            {...editForm.register(`lines.${index}.unitPrice`, {
                              valueAsNumber: true,
                            })}
                          />
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <Controller
                            control={createForm.control}
                            name={`lines.${index}.unit`}
                            render={({ field: f }) => (
                              <Select
                                value={f.value}
                                onValueChange={f.onChange}
                              >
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
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Price"
                            className={touchInputClass}
                            {...createForm.register(
                              `lines.${index}.unitPrice`,
                              { valueAsNumber: true },
                            )}
                          />
                        </div>
                      )}
                    </FormField>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="mt-6 text-danger"
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                      aria-label="Remove line"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    isEdit
                      ? editForm.setValue("lines", [
                          ...editForm.getValues("lines"),
                          {
                            stockItemId: "",
                            description: "",
                            quantity: 1,
                            unit: SaleUnit.TRAY,
                            unitPrice: 0,
                          },
                        ])
                      : append({
                          stockItemId: "",
                          description: "",
                          quantity: 1,
                          unit: SaleUnit.TRAY,
                          unitPrice: 0,
                        } as never)
                  }
                >
                  <Plus className="mr-1.5 size-4" />
                  Add line
                </Button>
              </div>
            </FormSection>

            {!isEdit && (
              <>
                <FormSection title="Buyer & credit" columns={3}>
                  <FormField
                    label="Buyer"
                    error={createForm.formState.errors.buyerId?.message}
                  >
                    <div className="flex gap-2">
                      <Controller
                        control={createForm.control}
                        name="buyerId"
                        render={({ field }) => (
                          <Select
                            value={field.value || "__none__"}
                            onValueChange={(value) =>
                              field.onChange(value === "__none__" ? "" : value)
                            }
                          >
                            <SelectTrigger className={touchInputClass}>
                              <SelectValue placeholder="Walk-in / choose buyer" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">No buyer</SelectItem>
                              {buyers.map((b) => (
                                <SelectItem key={b.id} value={b.id}>
                                  {b.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="shrink-0"
                        onClick={() => setShowBuyerForm((v) => !v)}
                        aria-label="Add buyer"
                      >
                        <UserPlus className="size-4" />
                      </Button>
                    </div>
                  </FormField>
                  <FormField
                    label="Due date"
                    error={createForm.formState.errors.dueDate?.message}
                  >
                    <Input
                      type="date"
                      className={touchInputClass}
                      {...createForm.register("dueDate")}
                    />
                  </FormField>
                </FormSection>
                {showBuyerForm && (
                  <div className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
                    <FormField label="Buyer name">
                      <Input
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        className={touchInputClass}
                      />
                    </FormField>
                    <FormField label="Phone number">
                      <Input
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        className={touchInputClass}
                      />
                    </FormField>
                    <Button
                      type="button"
                      className="mt-6"
                      onClick={addBuyer}
                      disabled={mutations.createBuyer.isPending}
                    >
                      Save buyer
                    </Button>
                  </div>
                )}
                <FormSection title="Payment now" columns={3}>
                  <FormField label="Payment status">
                    <Controller
                      control={createForm.control}
                      name="paymentStatus"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className={touchInputClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              Not paid / credit
                            </SelectItem>
                            <SelectItem value="part">Part paid</SelectItem>
                            <SelectItem value="paid">Paid in full</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                  {paymentStatus !== "none" && (
                    <>
                      <FormField
                        label="Method"
                        error={
                          createForm.formState.errors.paymentMethod?.message
                        }
                      >
                        <Controller
                          control={createForm.control}
                          name="paymentMethod"
                          render={({ field }) => (
                            <Select
                              value={field.value ?? ""}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className={touchInputClass}>
                                <SelectValue placeholder="Choose method" />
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
                      {paymentStatus === "part" && (
                        <FormField
                          label="Amount paid"
                          error={
                            createForm.formState.errors.paymentAmount?.message
                          }
                        >
                          <Input
                            type="number"
                            step="0.01"
                            className={touchInputClass}
                            {...createForm.register("paymentAmount", {
                              setValueAs: (v) =>
                                v === "" ? undefined : Number(v),
                            })}
                          />
                        </FormField>
                      )}
                      {paymentStatus === "paid" && (
                        <FormField label="Amount paid">
                          <div
                            className={`${touchInputClass} flex items-center rounded-lg border border-border px-3 text-sm font-semibold`}
                          >
                            KES {total.toFixed(2)}
                          </div>
                        </FormField>
                      )}
                      <FormField label="Paid date">
                        <Input
                          type="date"
                          max={today()}
                          className={touchInputClass}
                          {...createForm.register("paidDate")}
                        />
                      </FormField>
                      <FormField label="Reference" span="2">
                        <Input
                          className={touchInputClass}
                          {...createForm.register("paymentReference")}
                        />
                      </FormField>
                    </>
                  )}
                </FormSection>
              </>
            )}

            <FormField label="Notes">
              {isEdit ? (
                <Textarea rows={3} {...editForm.register("notes")} />
              ) : (
                <Textarea rows={3} {...createForm.register("notes")} />
              )}
            </FormField>
          </div>

          <DialogFooter className={dialogFooterClass}>
            <div className="mr-auto text-sm text-foreground-muted">
              Sale total:{" "}
              <span className="font-semibold text-foreground">
                KES {total.toFixed(2)}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                !canSubmit ||
                (isEdit
                  ? mutations.update.isPending
                  : mutations.create.isPending)
              }
            >
              {(
                isEdit ? mutations.update.isPending : mutations.create.isPending
              )
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Record sale"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
