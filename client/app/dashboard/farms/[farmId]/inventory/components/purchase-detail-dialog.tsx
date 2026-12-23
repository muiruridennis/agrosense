"use client";

import { XCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney, UNIT_SHORT } from "@/utils/inventory.utils";
import {
  methodLabel,
  purchasePaymentSummary,
} from "@/lib/inventory/purchase-payment";
import { CurrentStock, StockPurchase } from "@/types/inventory";
import {
  compactDialogClass,
  dialogBodyClass,
  dialogFooterClass,
} from "./form-primitives";

interface Props {
  purchase: StockPurchase | null;
  item: CurrentStock;
  onOpenChange: (open: boolean) => void;
  onVoid: () => void;
  /** Hide the void button (e.g. worker, or part of the delivery is used). Default true. */
  canVoid?: boolean;
  /** Shown instead of the button when voiding is blocked for a reason. */
  voidBlockedReason?: string;
}

export function PurchaseDetailDialog({
  purchase,
  item,
  onOpenChange,
  onVoid,
  canVoid = true,
  voidBlockedReason,
}: Props) {
  if (!purchase) return null;

  const isVoided = !!purchase.voidedAt;
  const unitLabel = item.purchaseUnit
    ? UNIT_SHORT[item.purchaseUnit]
    : UNIT_SHORT[item.unit];

  return (
    <Dialog open={!!purchase} onOpenChange={onOpenChange}>
      <DialogContent className={compactDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="text-base">
                {purchase.supplierName}
              </DialogTitle>
              <DialogDescription className="mt-0.5">
                {purchase.invoiceNumber
                  ? `Invoice ${purchase.invoiceNumber}`
                  : "No invoice number"}
              </DialogDescription>
            </div>
            {isVoided && (
              <Badge
                variant="outline"
                className="shrink-0 rounded-full bg-muted text-foreground-muted"
              >
                Voided
              </Badge>
            )}
          </div>
        </DialogHeader>

        <div className={`${dialogBodyClass} space-y-4`}>
          {/* Purchase basics */}
          <Section title="Purchase">
            <Row
              label="Purchase date"
              value={formatDate(purchase.purchaseDate)}
            />
            {purchase.deliveryDate && (
              <Row
                label="Delivery date"
                value={formatDate(purchase.deliveryDate)}
              />
            )}
            <Row label="Quantity" value={`${purchase.quantity} ${unitLabel}`} />
            <Row label="Unit cost" value={formatMoney(purchase.costPerUnit)} />
            <Row
              label="Total"
              value={formatMoney(purchase.totalCost)}
              emphasis
            />
          </Section>

          {/* Base conversion, if relevant */}
          {item.purchaseUnit && (
            <Section title="Base conversion">
              <Row
                label="Base quantity"
                value={`${purchase.baseQuantity} ${UNIT_SHORT[item.unit]}`}
              />
              <Row
                label="Base unit cost"
                value={`${formatMoney(purchase.costPerBaseUnit)} / ${
                  UNIT_SHORT[item.unit]
                }`}
              />
            </Section>
          )}

          {/* Payment at purchase and credit terms */}
          <PaymentSection purchase={purchase} />

          {/* Supplier + invoice */}
          {(purchase.supplierPhone || purchase.invoiceNumber) && (
            <Section title="Supplier">
              {purchase.supplierPhone && (
                <Row label="Phone" value={purchase.supplierPhone} />
              )}
              {purchase.invoiceNumber && (
                <Row label="Invoice" value={purchase.invoiceNumber} />
              )}
            </Section>
          )}

          {/* Batch */}
          {(purchase.batchNumber || purchase.expiryDate) && (
            <Section title="Batch">
              {purchase.batchNumber && (
                <Row label="Batch number" value={purchase.batchNumber} />
              )}
              {purchase.expiryDate && (
                <Row label="Expires" value={formatDate(purchase.expiryDate)} />
              )}
            </Section>
          )}

          {/* Quality check */}
          {purchase.qualityCheck && (
            <Section title="Quality check">
              {typeof purchase.qualityCheck.appearance === "string" && (
                <Row
                  label="Appearance"
                  value={purchase.qualityCheck.appearance}
                />
              )}
              {typeof purchase.qualityCheck.smell === "string" && (
                <Row label="Smell" value={purchase.qualityCheck.smell} />
              )}
              {typeof purchase.qualityCheck.moisture === "string" && (
                <Row label="Moisture" value={purchase.qualityCheck.moisture} />
              )}
              {typeof purchase.qualityCheck.notes === "string" &&
                purchase.qualityCheck.notes.length > 0 && (
                  <Row label="Notes" value={purchase.qualityCheck.notes} />
                )}
              {purchase.qualityCheck.passedQC === false && (
                <p className="rounded-md bg-danger-bg p-2 text-xs text-danger">
                  This delivery failed the quality check.
                </p>
              )}
            </Section>
          )}

          {/* Free-text notes */}
          {purchase.notes && (
            <Section title="Notes">
              <p className="whitespace-pre-wrap text-sm text-foreground-muted">
                {purchase.notes}
              </p>
            </Section>
          )}

          {/* Void info */}
          {isVoided && (
            <Section title="Void">
              <Row label="Voided at" value={formatDate(purchase.voidedAt!)} />
              {purchase.voidReason && (
                <Row label="Reason" value={purchase.voidReason} />
              )}
            </Section>
          )}
        </div>

        <DialogFooter className={dialogFooterClass}>
          <Button
            type="button"
            variant="outline"
            className="h-11 sm:h-10"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {!isVoided && canVoid && (
            <Button
              type="button"
              variant="destructive"
              className="h-11 sm:h-10"
              onClick={onVoid}
            >
              <XCircle className="mr-1.5 size-3.5" />
              Void purchase
            </Button>
          )}
          {!isVoided && !canVoid && voidBlockedReason && (
            <p className="mr-auto max-w-xs text-xs text-foreground-subtle">
              {voidBlockedReason}
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Small helpers ─────────────────────────────────────────────

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-foreground-subtle">
        {title}
      </h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-foreground-subtle">{label}</span>
      <span
        className={`text-right tabular-nums ${
          emphasis ? "font-semibold text-foreground" : "text-foreground-muted"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function PaymentSection({ purchase }: { purchase: StockPurchase }) {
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
    <Section title="Payment">
      {s.paidAtPurchase && (
        <>
          <Row
            label={s.paidInFull ? "Paid in full" : "Paid at purchase"}
            value={formatMoney(s.paidAtPurchase.amount)}
            emphasis
          />
          {s.paidAtPurchase.method && (
            <Row label="Method" value={methodLabel(s.paidAtPurchase.method)} />
          )}
          {s.paidAtPurchase.date && (
            <Row label="Paid on" value={formatDate(s.paidAtPurchase.date)} />
          )}
          {s.paidAtPurchase.reference && (
            <Row label="Reference" value={s.paidAtPurchase.reference} />
          )}
        </>
      )}
      {s.dueDate && (
        <Row label="Balance due by" value={formatDate(s.dueDate)} />
      )}
      <p className="text-xs text-foreground-subtle">
        Anything paid after the purchase is recorded in Finance.
      </p>
    </Section>
  );
}
