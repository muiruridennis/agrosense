// …/inventory/[itemId]/components/purchase-payment-badges.tsx
//
// What was settled when the purchase was recorded, and when the balance is
// due. Later payments are recorded in Finance, so a credit purchase is never
// shown as "unpaid" here — only that terms were given.
"use client";

import { formatDate, formatMoneyShort } from "@/utils/inventory.utils";
import { methodLabel, purchasePaymentSummary } from "@/lib/inventory/purchase-payment";
import type { StockPurchase } from "@/types/inventory";

import { MetadataBadge } from "./metadata-badge";

export function PurchasePaymentBadges({ purchase }: { purchase: StockPurchase }) {
  if (purchase.voidedAt) return null;
  const s = purchasePaymentSummary({
    totalCost: purchase.totalCost,
    paidAmount: purchase.paidAmount ?? null,
    paidDate: purchase.paidDate ?? null,
    paymentMethod: purchase.paymentMethod ?? null,
    paymentReference: purchase.paymentReference ?? null,
    dueDate: purchase.dueDate ?? null,
  });
  if (!s.paidAtPurchase && !s.dueDate) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      {s.paidAtPurchase &&
        (s.paidInFull ? (
          <MetadataBadge
            tone="success"
            label={`Paid${s.paidAtPurchase.method ? ` · ${methodLabel(s.paidAtPurchase.method)}` : ""}`}
          />
        ) : (
          <MetadataBadge
            tone="warning"
            label={`Part paid · ${formatMoneyShort(s.paidAtPurchase.amount)}`}
          />
        ))}
      {s.dueDate && <MetadataBadge tone="info" label={`Due ${formatDate(s.dueDate)}`} />}
    </div>
  );
}