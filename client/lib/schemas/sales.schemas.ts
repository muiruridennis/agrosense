// lib/schemas/sales.schemas.ts
import { z } from "zod";
import { SaleCategory, SaleUnit, SalePaymentMethod } from "@/types/sales";

const CATEGORY_VALUES = Object.values(SaleCategory) as [
  SaleCategory,
  ...SaleCategory[],
];
const UNIT_VALUES = Object.values(SaleUnit) as [SaleUnit, ...SaleUnit[]];
const METHOD_VALUES = Object.values(SalePaymentMethod) as [
  SalePaymentMethod,
  ...SalePaymentMethod[],
];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

// ── Sale line (shared by create + update) ────────────────────────────────
export const saleLineSchema = z.object({
  id: z.string().optional(), // present only when editing an existing line
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(150, "Keep the description under 150 characters"),
  quantity: z.number().positive("Quantity must be greater than zero"),
  unit: z.enum(UNIT_VALUES),
  unitPrice: z
    .number()
    .positive("Enter a unit price greater than zero")
    .max(1_000_000_000, "Unit price is too large"),
  stockItemId: z.string().uuid().nullable().optional(),
});
export type SaleLineFormValues = z.infer<typeof saleLineSchema>;

// ── Create sale ──────────────────────────────────────────────────────────
export const createSaleSchema = z
  .object({
    saleDate: isoDate,
    category: z.enum(CATEGORY_VALUES),
    buyerId: z.string().uuid().nullable().optional(),
    dueDate: isoDate.optional().or(z.literal("")),
    receiptNumber: z.string().trim().max(100).optional().or(z.literal("")),
    notes: z.string().trim().max(1000).optional().or(z.literal("")),
    lines: z.array(saleLineSchema).min(1, "Add at least one line").max(50),

    // Payment at sale time
    paymentStatus: z.enum(["paid", "part", "unpaid"]),
    paymentMethod: z.enum(METHOD_VALUES).optional(),
    paymentAmount: z.number().positive("Enter the amount paid").optional(),
    paymentReference: z.string().trim().max(100).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const add = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", message, path: [path] });

    const today = new Date().toISOString().slice(0, 10);
    if (data.saleDate > today) {
      add("saleDate", "The sale date cannot be in the future");
    }

    const total = data.lines.reduce(
      (sum, line) => sum + (line.quantity || 0) * (line.unitPrice || 0),
      0,
    );

    if (data.dueDate && data.dueDate < data.saleDate) {
      add("dueDate", "Due date cannot be before the sale date");
    }

    if (data.paymentStatus === "unpaid") {
      if (!data.buyerId) add("buyerId", "Choose a buyer for an on-credit sale");
      if (!data.dueDate) add("dueDate", "Choose when this credit sale is due");
      return;
    }

    if (!data.paymentMethod) {
      add("paymentMethod", "Choose how the payment was made");
    }

    if (data.paymentStatus === "part") {
      if (data.paymentAmount === undefined) {
        add("paymentAmount", "Enter the amount paid now");
      } else if (data.paymentAmount >= total) {
        add("paymentAmount", "This is the full amount — choose Paid in full");
      } else {
        if (!data.buyerId)
          add("buyerId", "Choose a buyer for the remaining balance");
        if (!data.dueDate)
          add("dueDate", "Choose when the remaining balance is due");
      }
    }
  });
export type CreateSaleFormValues = z.infer<typeof createSaleSchema>;

// ── Update sale (no buyer/payment — those are fixed after creation) ──────
export const updateSaleSchema = z.object({
  saleDate: isoDate,
  category: z.enum(CATEGORY_VALUES),
  dueDate: isoDate.optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  lines: z.array(saleLineSchema).min(1, "Add at least one line").max(50),
});
export type UpdateSaleFormValues = z.infer<typeof updateSaleSchema>;

// ── Void sale ────────────────────────────────────────────────────────────
export const voidSaleSchema = z.object({
  reason: z.string().trim().min(1, "A reason is required").max(300),
});
export type VoidSaleFormValues = z.infer<typeof voidSaleSchema>;

// ── Record payment ───────────────────────────────────────────────────────
export const recordPaymentSchema = z.object({
  amount: z.number().positive("Enter the amount received"),
  paidDate: isoDate,
  method: z.enum(METHOD_VALUES),
  reference: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type RecordPaymentFormValues = z.infer<typeof recordPaymentSchema>;

// ── Buyer ────────────────────────────────────────────────────────────────
export const createBuyerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  phoneNumber: z.string().trim().min(1, "Phone number is required").max(25),
  alternatePhone: z.string().trim().max(25).optional().or(z.literal("")),
  idNumber: z.string().trim().max(30).optional().or(z.literal("")),
  location: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});
export type CreateBuyerFormValues = z.infer<typeof createBuyerSchema>;

export const updateBuyerSchema = createBuyerSchema.partial();
export type UpdateBuyerFormValues = z.infer<typeof updateBuyerSchema>;

// ── Acknowledgement ──────────────────────────────────────────────────────
export const confirmAckSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});
export type ConfirmAckFormValues = z.infer<typeof confirmAckSchema>;

export const manualAckSchema = z.object({
  note: z.string().trim().max(300).optional().or(z.literal("")),
});
export type ManualAckFormValues = z.infer<typeof manualAckSchema>;
