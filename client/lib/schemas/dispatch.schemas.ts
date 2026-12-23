// lib/schemas/dispatch.schemas.ts
import { z } from "zod";
import { DispatchPurpose } from "@/types/dispatch";

const PURPOSE_VALUES = Object.values(DispatchPurpose) as [
  DispatchPurpose,
  ...DispatchPurpose[],
];
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

// A SALE line: names a sale line + how much of it (in the sale's unit).
const saleLineSchema = z.object({
  saleLineId: z.string().uuid(),
  saleQuantity: z.number().positive("Must be greater than zero"),
  stockItemId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

// A non-SALE line: names a stock item + the physical quantity (its own unit).
const stockLineSchema = z.object({
  stockItemId: z.string().uuid(),
  quantity: z.number().positive("Must be greater than zero"),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export const createDispatchSchema = z
  .object({
    dispatchDate: isoDate,
    purpose: z.enum(PURPOSE_VALUES),
    saleId: z.string().uuid().nullable().optional(),
    recipientName: z.string().trim().max(150).optional().or(z.literal("")),
    recipientPhone: z.string().trim().max(30).optional().or(z.literal("")),
    destinationLocation: z.string().trim().max(255).optional().or(z.literal("")),
    notes: z.string().trim().max(1000).optional().or(z.literal("")),
    // Present only in SALE mode; the dialog swaps between these two editors.
    saleLines: z.array(saleLineSchema).optional(),
    stockLines: z.array(stockLineSchema).optional(),
  })
  .superRefine((data, ctx) => {
    const add = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", message, path: [path] });

    if (data.purpose === DispatchPurpose.SALE) {
      if (!data.saleId) add("saleId", "Choose the sale this dispatch delivers");
      if (!data.saleLines || data.saleLines.length === 0) {
        add("saleLines", "Add at least one sale line");
      }
      if (data.stockLines && data.stockLines.length > 0) {
        add("stockLines", "A sale dispatch cannot take free stock lines");
      }
    } else {
      if (data.saleId) add("saleId", "Only a sale dispatch can point at a sale");
      if (!data.stockLines || data.stockLines.length === 0) {
        add("stockLines", "Add at least one stock line");
      }
      if (data.saleLines && data.saleLines.length > 0) {
        add("saleLines", "Only a sale dispatch delivers sale lines");
      }
    }
  });
export type CreateDispatchFormValues = z.infer<typeof createDispatchSchema>;

// Update: same shape; purpose/sale changes require lines (the UI sends both).
export const updateDispatchSchema = createDispatchSchema;
export type UpdateDispatchFormValues = UpdateDispatchFormValuesType;
type UpdateDispatchFormValuesType = z.infer<typeof updateDispatchSchema>;

export const cancelDispatchSchema = z.object({
  reason: z.string().trim().min(3, "Give a reason (at least 3 characters)").max(300),
});
export type CancelDispatchFormValues = z.infer<typeof cancelDispatchSchema>;

export const voidDispatchSchema = cancelDispatchSchema;
export type VoidDispatchFormValues = z.infer<typeof voidDispatchSchema>;

export const confirmReceiptSchema = z.object({
  receivedByName: z.string().trim().min(1, "Enter who received the goods").max(150),
  receivedByPhone: z.string().trim().max(30).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ConfirmReceiptFormValues = z.infer<typeof confirmReceiptSchema>;

export const disputeReceiptSchema = z.object({
  notes: z.string().trim().min(1, "Say what is wrong with the delivery").max(500),
});
export type DisputeReceiptFormValues = z.infer<typeof disputeReceiptSchema>;