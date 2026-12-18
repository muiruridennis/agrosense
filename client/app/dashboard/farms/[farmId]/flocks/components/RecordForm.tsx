// app/dashboard/farms/[farmId]/poultry/components/RecordForm.tsx
"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  useSubmitFlockRecord,
  useUpdateFlockRecord,
} from "../../../../../../lib/hooks/usePoultry";
import type { FlockRecord } from "../types";
import { useStockItems } from "@/lib/hooks/useInventory";
import { StockCategory, type StockItem } from "@/types/inventory";

/* ═══════════════════════════════════════════════════════════════
   SCHEMA
   ═══════════════════════════════════════════════════════════════ */

const baseSchema = z.object({
  recordDate: z.string().min(1, "Date is required"),
  mortality: z.coerce.number().min(0).default(0),
  culls: z.coerce.number().min(0).default(0),
  feedConsumedKg: z.coerce.number().min(0).default(0),
  waterConsumedLitres: z.coerce.number().min(0).optional(),
  sickBirds: z.coerce.number().min(0).default(0),
  morningEggs: z.coerce.number().min(0).optional(),
  eveningEggs: z.coerce.number().min(0).optional(),
  brokenEggs: z.coerce.number().min(0).default(0),
  dirtyEggs: z.coerce.number().min(0).default(0),
  avgBodyWeightKg: z.coerce.number().min(0).optional(),
  remarks: z.string().optional(),
  consumptions: z
    .array(
      z.object({
        itemId: z.string().min(1, "Choose an item"),
        quantity: z.coerce
          .number()
          .positive("Quantity must be greater than zero"),
        notes: z.string().max(500).optional(),
      }),
    )
    .default([]),
});

const getRecordSchema = (flockType: "layers" | "broilers") => {
  if (flockType === "layers") {
    return baseSchema.superRefine((data, ctx) => {
      if (!data.morningEggs && !data.eveningEggs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least morning or evening eggs is required",
          path: ["morningEggs"],
        });
      }
    });
  }
  if (flockType === "broilers") {
    return baseSchema.superRefine((data, ctx) => {
      if (!data.avgBodyWeightKg) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Average weight is required for broilers",
          path: ["avgBodyWeightKg"],
        });
      }
    });
  }
  return baseSchema;
};

type RecordFormData = z.infer<typeof baseSchema>;

/* ═══════════════════════════════════════════════════════════════
   SHARED FORM FIELDS
   Used by both the dialog wrapper and the inline page.
   ═══════════════════════════════════════════════════════════════ */

interface RecordFormFieldsProps {
  farmId: string;
  flockId: string;
  flockType: "layers" | "broilers";
  editingRecord?: FlockRecord;
  onSuccess?: () => void;
  onCancel?: () => void;
  /** "inline" removes the border/background so the parent supplies its own. */
  variant?: "dialog" | "inline";
}

export function RecordFormFields({
  farmId,
  flockId,
  flockType,
  editingRecord,
  onSuccess,
  onCancel,
  variant = "dialog",
}: RecordFormFieldsProps) {
  const isEditing = !!editingRecord;

  const createRecord = useSubmitFlockRecord(farmId, flockId);
  const updateRecord = useUpdateFlockRecord(farmId, editingRecord?.id || "");

  const isPending = isEditing ? updateRecord.isPending : createRecord.isPending;
  const stockItemsQuery = useStockItems(farmId, undefined, false);

console.log("RecordForm rendered");
console.log("Farm ID:", farmId);
console.log("Stock query state:", {
  data: stockItemsQuery.data,
  isLoading: stockItemsQuery.isLoading,
  isFetching: stockItemsQuery.isFetching,
  isError: stockItemsQuery.isError,
  error: stockItemsQuery.error,
});
  const consumptionItems = (stockItemsQuery.data ?? []).filter(
    (item: StockItem) =>
      item.isActive &&
      (item.category === StockCategory.FEED ||
        item.category === StockCategory.SUPPLEMENT),
  );

  const form = useForm<RecordFormData>({
    resolver: zodResolver(getRecordSchema(flockType)) as any,
    defaultValues: {
      recordDate: new Date().toISOString().split("T")[0],
      mortality: 0,
      culls: 0,
      feedConsumedKg: undefined as any,
      waterConsumedLitres: undefined,
      sickBirds: 0,
      morningEggs: undefined,
      eveningEggs: undefined,
      brokenEggs: 0,
      dirtyEggs: 0,
      avgBodyWeightKg: undefined,
      remarks: "",
      consumptions: [],
    },
  });

  const {
    fields: consumptionFields,
    append: appendConsumption,
    remove: removeConsumption,
  } = useFieldArray({
    control: form.control,
    name: "consumptions",
  });

  useEffect(() => {
    if (editingRecord) {
      form.reset({
        recordDate: editingRecord.recordDate.split("T")[0],
        mortality: editingRecord.mortality || 0,
        culls: editingRecord.culls || 0,
        feedConsumedKg: editingRecord.feedConsumedKg || undefined,
        waterConsumedLitres: editingRecord.waterConsumedLitres || undefined,
        sickBirds: editingRecord.sickBirds || 0,
        morningEggs: editingRecord.morningEggs || undefined,
        eveningEggs: editingRecord.eveningEggs || undefined,
        brokenEggs: editingRecord.brokenEggs || 0,
        dirtyEggs: editingRecord.dirtyEggs || 0,
        avgBodyWeightKg: editingRecord.avgBodyWeightKg || undefined,
        remarks: editingRecord.remarks || "",
        consumptions: (editingRecord.consumptions ?? []).map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          notes: line.notes ?? "",
        })),
      });
    }
  }, [editingRecord, form]);

  const onSubmit = async (data: RecordFormData) => {
    const consumptions = data.consumptions
      .filter((line) => line.itemId)
      .map((line) => ({
        itemId: line.itemId,
        quantity: Number(line.quantity),
        ...(line.notes?.trim() ? { notes: line.notes.trim() } : {}),
      }));

    const feedConsumedFromInventory = consumptions.reduce((sum, line) => {
      const item = consumptionItems.find(
        (candidate: StockItem) => candidate.id === line.itemId,
      );
      return item?.category === StockCategory.FEED
        ? sum + Number(line.quantity)
        : sum;
    }, 0);

    const payload = {
      recordDate: data.recordDate,
      mortalityCount: data.mortality,
      cullingCount: data.culls,
      cullingReason: data.culls > 0 ? undefined : undefined,
      sickCount: data.sickBirds,
      feedConsumedKg:
        data.feedConsumedKg !== undefined
          ? data.feedConsumedKg
          : Number(feedConsumedFromInventory.toFixed(3)),
      ...(data.waterConsumedLitres !== undefined
        ? { waterConsumedLitres: data.waterConsumedLitres }
        : {}),
      ...(data.remarks?.trim() ? { notes: data.remarks.trim() } : {}),
      consumptions,
      ...(flockType === "layers" &&
      (data.morningEggs !== undefined || data.eveningEggs !== undefined)
        ? {
            eggCollection: {
              ...(data.morningEggs !== undefined
                ? { morning: { eggs: data.morningEggs } }
                : {}),
              ...(data.eveningEggs !== undefined
                ? { evening: { eggs: data.eveningEggs } }
                : {}),
            },
          }
        : {}),
      ...(flockType === "broilers" && data.avgBodyWeightKg !== undefined
        ? {
            growthRecord: { averageWeightKg: data.avgBodyWeightKg },
          }
        : {}),
    };

    if (isEditing && editingRecord) {
      await updateRecord.mutateAsync({
        recordId: editingRecord.id,
        data: payload,
      });
    } else {
      await createRecord.mutateAsync(payload);
    }
    form.reset();
    onSuccess?.();
  };

  const containerCls = variant === "inline" ? "space-y-5" : "space-y-4";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={containerCls}>
        <FormField
          control={form.control}
          name="recordDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Date <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="mortality"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mortality (# birds)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="feedConsumedKg"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Feed Consumed (kg)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="sickBirds"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Sick Birds</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="waterConsumedLitres"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Water Consumed (L)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {flockType === "layers" && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
            <p className="mb-2 text-xs font-medium text-primary">
              Egg Production
            </p>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="morningEggs"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Morning Eggs</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="eveningEggs"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Evening Eggs</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="brokenEggs"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Broken Eggs</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dirtyEggs"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dirty Eggs</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              <span className="text-destructive">*</span> At least morning or
              evening eggs is required
            </p>
          </div>
        )}

        {flockType === "broilers" && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
            <p className="mb-2 text-xs font-medium text-primary">
              Broiler Metrics
            </p>
            <FormField
              control={form.control}
              name="avgBodyWeightKg"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Average Weight (kg){" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.0"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <FormField
          control={form.control}
          name="remarks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Health observations, issues, etc."
                  rows={2}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-2 rounded-lg border p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium">Inventory used</p>
              <p className="text-[10px] text-muted-foreground">
                Choose active feed or supplement items. Approved records deduct
                them from inventory.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendConsumption({ itemId: "", quantity: 0, notes: "" })
              }
              disabled={
                stockItemsQuery.isLoading || consumptionItems.length === 0
              }
            >
              <Plus className="mr-1 h-3.5 w-3.5" /> Add item
            </Button>
          </div>

          {stockItemsQuery.isLoading && (
            <p className="text-[10px] text-muted-foreground">
              Loading inventory items…
            </p>
          )}

          {!stockItemsQuery.isLoading && consumptionItems.length === 0 && (
            <p className="text-[10px] text-muted-foreground">
              No active feed or supplement items are available.
            </p>
          )}

          {consumptionFields.map((field, index) => {
            const itemId = form.watch(`consumptions.${index}.itemId`);
            const selected = consumptionItems.find(
              (item: StockItem) => item.id === itemId,
            );
            const lineErrors = form.formState.errors.consumptions?.[index];

            return (
              <div key={field.id} className="space-y-2 rounded-md border p-2">
                <div className="grid grid-cols-[1fr_100px_36px] gap-2">
                  <div>
                    <select
                      className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
                      aria-invalid={!!lineErrors?.itemId}
                      {...form.register(`consumptions.${index}.itemId`)}
                    >
                      <option value="">Choose item</option>
                      {consumptionItems.map((item: StockItem) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.category}, {item.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    type="number"
                    step="0.001"
                    min="0.001"
                    placeholder={selected ? selected.unit : "Qty"}
                    aria-invalid={!!lineErrors?.quantity}
                    {...form.register(`consumptions.${index}.quantity`, {
                      valueAsNumber: true,
                    })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => removeConsumption(index)}
                    aria-label="Remove inventory item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                {lineErrors?.itemId?.message && (
                  <p className="text-[10px] text-destructive">
                    {lineErrors.itemId.message}
                  </p>
                )}
                {lineErrors?.quantity?.message && (
                  <p className="text-[10px] text-destructive">
                    {lineErrors.quantity.message}
                  </p>
                )}
                <Input
                  type="text"
                  maxLength={500}
                  placeholder="Notes, e.g. Morning and evening feeding"
                  {...form.register(`consumptions.${index}.notes`)}
                />
              </div>
            );
          })}

          {stockItemsQuery.isError && (
            <p className="text-[10px] text-destructive">
              Couldn't load inventory items.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isPending}>
            {isPending
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Save Record"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

/* ═══════════════════════════════════════════════════════════════
   DIALOG WRAPPER
   Used by FlockDetailsSheet and anywhere else that wants the form
   as a modal. The page uses RecordFormFields directly.
   ═══════════════════════════════════════════════════════════════ */

interface RecordFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  flockId: string;
  flockType: "layers" | "broilers";
  editingRecord?: FlockRecord;
  onSuccess?: () => void;
}

export function RecordForm({
  open,
  onOpenChange,
  farmId,
  flockId,
  flockType,
  editingRecord,
  onSuccess,
}: RecordFormProps) {
  const isEditing = !!editingRecord;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Daily Record" : "Add Daily Record"}
          </DialogTitle>
          {isEditing && editingRecord && (
            <p className="text-sm text-muted-foreground">
              Record for{" "}
              {new Date(editingRecord.recordDate).toLocaleDateString()}
            </p>
          )}
        </DialogHeader>
        <RecordFormFields
          farmId={farmId}
          flockId={flockId}
          flockType={flockType}
          editingRecord={editingRecord}
          onSuccess={() => {
            onOpenChange(false);
            onSuccess?.();
          }}
          variant="dialog"
        />
      </DialogContent>
    </Dialog>
  );
}
