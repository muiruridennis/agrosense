// lib/sales/insights.ts
//
// Pure decision logic for the Sales screens — no React, no fetching — so the
// rules ("what needs attention", "can this be voided/edited") live in one
// tested place instead of being re-derived in each component.
//
// These mirror the server's own guards (SalesService) so the UI can explain a
// blocker up front instead of letting someone fill a form and get a 409.

import {
  PaymentTerms,
  SaleStatus,
  type SaleView,
  type SettlementStatus,
} from "@/types/sales";
import { daysBetweenISO, outstandingOf, todayISO } from "@/utils/sales.utils";

const EPS = 0.001;

/* ═══════════════════════════════════════════════════════════════════════
   ATTENTION — what needs a person's eyes on the sales list
   ═══════════════════════════════════════════════════════════════════════ */

export type AttentionTone = "danger" | "warning" | "info";

export interface SaleAttentionReason {
  kind: "settlement" | "fulfilment" | "overdue" | "ack";
  tone: AttentionTone;
  text: string;
}

export interface SaleAttentionRow {
  saleId: string;
  receiptNumber: string | null;
  buyerName: string | null;
  totalAmount: number;
  severity: "critical" | "warning" | "info";
  reasons: SaleAttentionReason[];
}

const SEVERITY_RANK = { critical: 0, warning: 1, info: 2 } as const;

const fmtMoney = (n: number) =>
  `KES ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** Outstanding credit that is past its due date. */
function isOverdue(sale: SaleView, today: string): boolean {
  if (sale.status === SaleStatus.VOIDED) return false;
  if (sale.terms !== PaymentTerms.CREDIT) return false;
  if (!sale.dueDate) return false;
  const owed = outstandingOf(sale);
  if (owed <= EPS) return false;
  return daysBetweenISO(sale.dueDate, today) > 0;
}

/**
 * One row per sale that has something worth flagging:
 *  - over-delivery (more dispatched than sold) — danger;
 *  - credit outstanding and overdue — danger;
 *  - credit outstanding, not yet due — warning;
 *  - part-delivered — warning (deliveries in progress);
 *  - terms locked by buyer confirmation — info (can't edit anymore).
 * Voided sales are ignored.
 */
export function buildSaleAttention(
  sales: SaleView[],
  today: string = todayISO(),
): SaleAttentionRow[] {
  const rows: SaleAttentionRow[] = [];

  for (const sale of sales) {
    if (sale.status === SaleStatus.VOIDED) continue;

    const reasons: SaleAttentionReason[] = [];

    if (sale.fulfilment?.status === "over") {
      reasons.push({
        kind: "fulfilment",
        tone: "danger",
        text: "More has been dispatched than was sold",
      });
    } else if (sale.fulfilment?.status === "partial") {
      reasons.push({
        kind: "fulfilment",
        tone: "warning",
        text: "Partly delivered — a dispatch is still outstanding",
      });
    }

    const owed = outstandingOf(sale);
    if (owed > EPS) {
      if (isOverdue(sale, today)) {
        const days = sale.dueDate ? daysBetweenISO(sale.dueDate, today) : 0;
        reasons.push({
          kind: "overdue",
          tone: "danger",
          text: `${fmtMoney(owed)} overdue by ${days} day${days === 1 ? "" : "s"}`,
        });
      } else {
        reasons.push({
          kind: "settlement",
          tone: "warning",
          text: `${fmtMoney(owed)} outstanding${sale.dueDate ? `, due ${sale.dueDate}` : ""}`,
        });
      }
    }

    if (sale.termsLocked) {
      reasons.push({
        kind: "ack",
        tone: "info",
        text: "Buyer has confirmed — terms are locked",
      });
    }

    if (reasons.length === 0) continue;

    const dangerous = reasons.some((r) => r.tone === "danger");
    const severity = dangerous
      ? "critical"
      : reasons.some((r) => r.tone === "warning")
        ? "warning"
        : "info";

    rows.push({
      saleId: sale.id,
      receiptNumber: sale.receiptNumber,
      buyerName: sale.buyerName,
      totalAmount: sale.totalAmount,
      severity,
      reasons,
    });
  }

  return rows.sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      (a.receiptNumber ?? "").localeCompare(b.receiptNumber ?? ""),
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   CAN VOID / CAN EDIT — mirror the server's guards
   ═══════════════════════════════════════════════════════════════════════ */

export interface GuardResult {
  allowed: boolean;
  reason?: string;
}

/**
 * A sale can be voided when it is not already voided, nothing has been paid
 * against it (Finance), and no dispatch still points at it. The server
 * enforces the same rules; this lets the dialog explain a blocker up front.
 *
 * `activeDispatches` is optional because we may not have fetched it; the
 * server will still refuse a void if any exist.
 */
export function canVoidSale(
  sale: Pick<SaleView, "status" | "settlement" | "terms" | "totalAmount">,
  activeDispatches?: { number: string; status: string }[],
): GuardResult {
  if (sale.status === SaleStatus.VOIDED) {
    return { allowed: false, reason: "Already voided" };
  }
  const paid = sale.settlement
    ? sale.settlement.amountPaid
    : sale.terms === PaymentTerms.CASH
      ? sale.totalAmount
      : 0;
  if (paid > EPS) {
    return {
      allowed: false,
      reason: `KES ${paid} has been paid. Void its payments first.`,
    };
  }
  if (activeDispatches && activeDispatches.length > 0) {
    const list = activeDispatches
      .map((d) => `${d.number} ${d.status.toLowerCase()}`)
      .join(", ");
    return {
      allowed: false,
      reason: `This sale has dispatches (${list}). Cancel or void them first.`,
    };
  }
  return { allowed: true };
}

/**
 * A sale can be edited when it is not voided. Once the buyer has confirmed
 * the terms are locked: only notes stay editable.
 *   canEdit       → full edit dialog
 *   canEditNotes  → notes-only edit
 */
export function canEditSale(
  sale: Pick<SaleView, "status" | "termsLocked">,
): { canEdit: boolean; canEditNotes: boolean; reason?: string } {
  if (sale.status === SaleStatus.VOIDED) {
    return { canEdit: false, canEditNotes: false, reason: "This sale is voided" };
  }
  if (sale.termsLocked) {
    return {
      canEdit: false,
      canEditNotes: true,
      reason: "The buyer has confirmed this sale, so only notes can change.",
    };
  }
  return { canEdit: true, canEditNotes: true };
}

/* ═══════════════════════════════════════════════════════════════════════
   SETTLEMENT / FULFILMENT display helpers
   ═══════════════════════════════════════════════════════════════════════ */

/** What the settlement summary should read as, from Finance or inferred. */
export function settlementStatusOf(
  sale: Pick<SaleView, "settlement" | "terms" | "status">,
): SettlementStatus {
  if (sale.status === SaleStatus.VOIDED) return "voided";
  if (sale.settlement) return sale.settlement.status;
  return sale.terms === PaymentTerms.CASH ? "paid" : "unpaid";
}

/** Line-level delivery progress, joined by sale line id. */
export function dispatchedByLine(
  sale: Pick<SaleView, "fulfilment">,
): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of sale.fulfilment?.lines ?? []) {
    m.set(l.lineId, l.dispatched);
  }
  return m;
}