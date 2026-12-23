// lib/schemas/inventory.schemas.ts
import { z } from "zod";
import {
  StockAdjustmentReason,
  StockCategory,
  StockConsumptionSource,
  StockUnit,
} from "@/types/inventory";

const CATEGORY_VALUES = Object.values(StockCategory) as [
  StockCategory,
  ...StockCategory[],
];
const UNIT_VALUES = Object.values(StockUnit) as [StockUnit, ...StockUnit[]];
const ADJUST_REASON_VALUES = Object.values(StockAdjustmentReason) as [
  StockAdjustmentReason,
  ...StockAdjustmentReason[],
];
const SOURCE_TYPE_VALUES = Object.values(StockConsumptionSource) as [
  StockConsumptionSource,
  ...StockConsumptionSource[],
];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

// ── Stock Item ────────────────────────────────────────────────────────────
export const createStockItemSchema = z
  .object({
    category: z.enum(CATEGORY_VALUES),
    name: z.string().trim().min(1, "Name is required").max(150),
    description: z.string().trim().max(200).optional().or(z.literal("")),
    unit: z.enum(UNIT_VALUES),
    purchaseUnit: z.enum(UNIT_VALUES).nullable().optional(),
    // Optional: an item bought in its own tracking unit (kg of mash, bought
    // by the kg) has no conversion factor. The refine below makes it
    // required exactly when the purchase unit differs.
    unitsPerPurchaseUnit: z
      .number()
      .positive("Must be greater than zero")
      .max(1_000_000, "Too large")
      .optional(),
    minStockLevel: z.number().min(0, "Cannot be negative"),
    optimalStockDays: z.number().min(0).max(365),
    leadTimeDays: z.number().int().min(0).max(90).optional(),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .refine(
    (data) => {
      if (!data.purchaseUnit || data.purchaseUnit === data.unit) return true;
      return (
        data.unitsPerPurchaseUnit !== undefined && data.unitsPerPurchaseUnit > 0
      );
    },
    {
      message:
        "Conversion factor is required when the purchase unit differs from the tracking unit",
      path: ["unitsPerPurchaseUnit"],
    },
  );

export type CreateStockItemFormValues = z.infer<typeof createStockItemSchema>;

// ── Purchase ──────────────────────────────────────────────────────────────
export const createStockPurchaseSchema = z
  .object({
    itemId: z.uuid(),
    purchaseDate: isoDate,
    quantity: z.number().positive("Quantity must be greater than zero"),
    costPerUnit: z.number().min(0),
    supplierName: z.string().trim().min(1, "Supplier is required").max(150),
    supplierPhone: z.string().trim().max(30).optional().or(z.literal("")),
    batchNumber: z.string().trim().max(100).optional().or(z.literal("")),
    expiryDate: isoDate.optional().or(z.literal("")),
    deliveryDate: isoDate.optional().or(z.literal("")),
    invoiceNumber: z.string().trim().max(100).optional().or(z.literal("")),
    notes: z.string().trim().max(1000).optional().or(z.literal("")),
    // QC
    qcAppearance: z.string().trim().max(100).optional().or(z.literal("")),
    qcSmell: z.string().trim().max(100).optional().or(z.literal("")),
    qcMoisture: z.string().trim().max(100).optional().or(z.literal("")),
    qcNotes: z.string().trim().max(500).optional().or(z.literal("")),
    qcPassed: z.boolean().optional(),
    // Payment at purchase time and credit terms
    paymentStatus: z.enum(["paid", "part", "unpaid"]),
    paymentMethod: z.enum(["cash", "mpesa", "bank", "other"]).optional(),
    paymentAmount: z.number().positive("Enter the amount paid").optional(),
    paymentReference: z.string().trim().max(100).optional().or(z.literal("")),
    paidDate: isoDate.optional().or(z.literal("")),
    dueDate: isoDate.optional().or(z.literal("")),
  })
  .refine((data) => !data.expiryDate || data.expiryDate >= data.purchaseDate, {
    message: "Expiry date must be on or after the purchase date",
    path: ["expiryDate"],
  })
  .superRefine((data, ctx) => {
    const add = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", message, path: [path] });

    if (data.dueDate && data.dueDate < data.purchaseDate) {
      add("dueDate", "The due date is before the purchase date");
    }
    if (data.paymentStatus === "unpaid") return;

    if (!data.paymentMethod) add("paymentMethod", "Choose how it was paid");
    if (data.paidDate && data.paidDate < data.purchaseDate) {
      add("paidDate", "The payment date is before the purchase date");
    }
    if (data.paymentStatus === "part") {
      const total = Math.round(data.quantity * data.costPerUnit * 100) / 100;
      if (data.paymentAmount === undefined) {
        add("paymentAmount", "Enter the amount paid");
      } else if (data.paymentAmount >= total) {
        add(
          "paymentAmount",
          "That is the full amount — choose “Paid in full” instead",
        );
      }
    }
  });

export type CreateStockPurchaseFormValues = z.infer<
  typeof createStockPurchaseSchema
>;

// ── Consumption ───────────────────────────────────────────────────────────
export const createStockConsumptionSchema = z
  .object({
    itemId: z.uuid(),
    consumptionDate: isoDate,
    quantity: z.number().positive("Quantity must be greater than zero"),
    flockId: z.string().uuid().nullable().optional(),
    sourceType: z.enum(SOURCE_TYPE_VALUES).optional(),
    sourceId: z.string().uuid().nullable().optional(),
    consumptionReason: z.string().trim().max(200).optional().or(z.literal("")),
    notes: z.string().trim().max(1000).optional().or(z.literal("")),
  })
  .refine(
    (data) =>
      !data.sourceId ||
      (data.sourceType && data.sourceType !== StockConsumptionSource.MANUAL),
    {
      message: "sourceType is required when sourceId is given",
      path: ["sourceType"],
    },
  );

export type CreateStockConsumptionFormValues = z.infer<
  typeof createStockConsumptionSchema
>;

// ── Adjustment ────────────────────────────────────────────────────────────
export const createStockAdjustmentSchema = z
  .object({
    itemId: z.uuid(),
    adjustmentDate: isoDate,
    reason: z.enum(ADJUST_REASON_VALUES),
    quantity: z.number().positive().optional(),
    countedQuantity: z.number().min(0).optional(),
    description: z.string().trim().min(1, "Description is required").max(1000),
  })
  .superRefine((data, ctx) => {
    if (data.reason === StockAdjustmentReason.RECOUNT) {
      if (data.countedQuantity === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Counted quantity is required for a recount",
          path: ["countedQuantity"],
        });
      }
    } else {
      if (data.quantity === undefined || data.quantity <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Quantity to remove is required",
          path: ["quantity"],
        });
      }
    }
  });

export type CreateStockAdjustmentFormValues = z.infer<
  typeof createStockAdjustmentSchema
>;

// ── Misc ──────────────────────────────────────────────────────────────────
export const voidRecordSchema = z.object({
  reason: z.string().trim().min(1, "A reason is required").max(300),
});
export type VoidRecordFormValues = z.infer<typeof voidRecordSchema>;

export const resolveAlertSchema = z.object({
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ResolveAlertFormValues = z.infer<typeof resolveAlertSchema>;

export const updateStockItemSchema = z.object({
  category: z.enum(CATEGORY_VALUES).optional(),
  name: z.string().trim().min(1, "Name is required").max(150).optional(),
  description: z.string().trim().max(200).optional().or(z.literal("")),
  minStockLevel: z.number().min(0, "Cannot be negative").optional(),
  optimalStockDays: z.number().min(0).max(365).optional(),
  leadTimeDays: z.number().int().min(0).max(90).optional(),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type UpdateStockItemFormValues = z.infer<typeof updateStockItemSchema>;

export const deactivateItemSchema = z.object({
  reason: z.string().trim().max(300).optional().or(z.literal("")),
});

export type DeactivateItemFormValues = z.infer<typeof deactivateItemSchema>;
