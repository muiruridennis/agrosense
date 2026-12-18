// utils/schemas/finance.schemas.ts
import { z } from "zod";
import {
  CostCategory,
  FinanceUnit,
  PaymentMethod,
  RevenueCategory,
} from "@/types/finance";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const COST_CATEGORY_VALUES = Object.values(CostCategory) as [
  CostCategory,
  ...CostCategory[],
];
const REVENUE_CATEGORY_VALUES = Object.values(RevenueCategory) as [
  RevenueCategory,
  ...RevenueCategory[],
];
const UNIT_VALUES = Object.values(FinanceUnit) as [FinanceUnit, ...FinanceUnit[]];
const METHOD_VALUES = Object.values(PaymentMethod) as [
  PaymentMethod,
  ...PaymentMethod[],
];

const baseEntrySchema = z.object({
  description: z.string().trim().min(1, "Description is required").max(150),
  entryDate: isoDate,
  quantity: z.number().positive().optional().nullable(),
  unit: z.enum(UNIT_VALUES).optional().nullable(),
  unitPrice: z.number().positive().optional().nullable(),
  totalAmount: z.number().positive("Amount must be greater than zero"),
  dueDate: isoDate.optional().nullable().or(z.literal("")),
  relatedFlockId: z.string().uuid().nullable().optional(),
  counterparty: z.string().trim().max(150).optional().or(z.literal("")),
  documentNumber: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  // Payment toggle
  payNow: z.boolean().optional(),
  paymentMethod: z.enum(METHOD_VALUES).optional(),
  paymentReference: z.string().trim().max(100).optional().or(z.literal("")),
});

export const createCostSchema = baseEntrySchema
  .extend({
    category: z.enum(COST_CATEGORY_VALUES),
  })
  .refine(
    (d) => !d.payNow || !!d.paymentMethod,
    {
      message: "Choose a payment method",
      path: ["paymentMethod"],
    },
  );

export const createRevenueSchema = baseEntrySchema
  .extend({
    category: z.enum(REVENUE_CATEGORY_VALUES),
  })
  .refine(
    (d) => !d.payNow || !!d.paymentMethod,
    {
      message: "Choose a payment method",
      path: ["paymentMethod"],
    },
  );

export type CreateCostFormValues = z.infer<typeof createCostSchema>;
export type CreateRevenueFormValues = z.infer<typeof createRevenueSchema>;