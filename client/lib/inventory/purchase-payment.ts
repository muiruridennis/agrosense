// lib/inventory/purchase-payment.ts
//
// Payment and credit terms on a purchase. What the form collects, what it
// sends, and how a stored purchase is described — as pure functions so the
// rules are tested, not buried in a dialog.
//
// Inventory records only what happened AT purchase time (paid now / on credit,
// and when it's due). Later payments are recorded in Finance, against the
// payable it creates, so nothing here claims to know whether a credit
// purchase has since been settled.

import type { StockPurchase } from "@/types/inventory";

/** Mirrors Finance's PaymentMethod enum (the API rejects anything else). */
export const PAYMENT_METHODS = ["cash", "mpesa", "bank", "other"] as const;
export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethodValue, string> = {
  cash: "Cash",
  mpesa: "M-Pesa",
  bank: "Bank transfer",
  other: "Other",
};

export type PaymentStatus = "paid" | "part" | "unpaid";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  paid: "Paid in full",
  part: "Part paid",
  unpaid: "Not paid yet",
};

 const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface PaymentFormValues {
  quantity: number;
  costPerUnit: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethodValue;
  paymentAmount?: number;
  paymentReference?: string;
  paidDate?: string;
  dueDate?: string;
}

export interface PaymentRequestFields {
  dueDate?: string;
  payment?: {
    amount: number;
    method: PaymentMethodValue;
    reference?: string;
    paidDate?: string;
  };
}

export const purchaseTotal = (v: Pick<PaymentFormValues, "quantity" | "costPerUnit">) =>
  round2((v.quantity || 0) * (v.costPerUnit || 0));

/**
 * The payment-related part of the purchase request.
 *  - "Not paid yet": no payment, optional due date.
 *  - "Part paid":    the typed amount, optional due date for the balance.
 *  - "Paid in full": the whole total, no due date (nothing left to pay).
 * A free delivery (total 0) has nothing to pay, whatever was chosen.
 */
export function purchasePaymentFields(v: PaymentFormValues): PaymentRequestFields {
  const total = purchaseTotal(v);
  const out: PaymentRequestFields = {};

  if (v.paymentStatus !== "paid" && v.dueDate) out.dueDate = v.dueDate;
  if (v.paymentStatus === "unpaid" || total <= 0 || !v.paymentMethod) return out;

  const amount = v.paymentStatus === "paid" ? total : round2(v.paymentAmount ?? 0);
  if (amount <= 0) return out;

  out.payment = {
    amount,
    method: v.paymentMethod,
    ...(v.paymentReference?.trim() ? { reference: v.paymentReference.trim() } : {}),
    ...(v.paidDate ? { paidDate: v.paidDate } : {}),
  };
  return out;
}

export interface PurchasePaymentSummary {
  /** Paid when the purchase was recorded; null if nothing was. */
  paidAtPurchase: { amount: number; method: string | null; reference: string | null; date: string | null } | null;
  paidInFull: boolean;
  /** When the balance is due; null if there are no terms or it was paid in full. */
  dueDate: string | null;
}

export function purchasePaymentSummary(
  p: Pick<
    StockPurchase,
    "totalCost" | "paidAmount" | "paidDate" | "paymentMethod" | "paymentReference" | "dueDate"
  >,
): PurchasePaymentSummary {
  const paid = p.paidAmount ?? 0;
  const paidInFull = paid > 0 && paid >= p.totalCost - 0.005;
  return {
    paidAtPurchase:
      paid > 0
        ? {
            amount: paid,
            method: p.paymentMethod ?? null,
            reference: p.paymentReference ?? null,
            date: p.paidDate ?? null,
          }
        : null,
    paidInFull,
    dueDate: paidInFull ? null : (p.dueDate ?? null),
  };
}

export const methodLabel = (m: string | null | undefined) =>
  m ? (PAYMENT_METHOD_LABEL[m as PaymentMethodValue] ?? m) : "";