// lib/dispatch/insights.ts
// Pure decision logic for Dispatch — mirrors the server's guards so the UI can
// explain a blocker up front instead of letting someone fill a form and get a 409.
import {
  DispatchPurpose,
  DispatchReceiptStatus,
  DispatchStatus,
  type DispatchView,
} from "@/types/dispatch";

const EPS = 0.0005;

export type AttentionTone = "danger" | "warning" | "info";

export interface DispatchAttentionReason {
  kind: "authorization" | "release" | "receipt" | "dispute";
  tone: AttentionTone;
  text: string;
}

export interface DispatchAttentionRow {
  dispatchId: string;
  dispatchNumber: string;
  purpose: DispatchPurpose;
  recipientName: string | null;
  severity: "critical" | "warning" | "info";
  reasons: DispatchAttentionReason[];
}

const SEVERITY_RANK = { critical: 0, warning: 1, info: 2 } as const;

/**
 * One row per dispatch that needs a person's eyes:
 *  - READY and waiting on a manager's authorization — warning;
 *  - READY and authorized (or needing none) → can be released — info;
 *  - DISPATCHED and receipt still PENDING — warning (once past dispatchedAt);
 *  - DISPATCHED and receipt DISPUTED — danger.
 * Cancelled/voided/draft are ignored.
 */
export function buildDispatchAttention(sales: DispatchView[]): DispatchAttentionRow[] {
  const rows: DispatchAttentionRow[] = [];

  for (const d of sales) {
    const reasons: DispatchAttentionReason[] = [];

    if (d.status === DispatchStatus.READY) {
      if (d.authorizationRequired && !d.authorizedAt) {
        reasons.push({
          kind: "authorization",
          tone: "warning",
          text: "Waiting for a manager to authorize",
        });
      } else {
        reasons.push({
          kind: "release",
          tone: "info",
          text: "Ready to release — stock will be issued on release",
        });
      }
    }

    if (d.status === DispatchStatus.DISPATCHED) {
      if (d.receiptStatus === DispatchReceiptStatus.DISPUTED) {
        reasons.push({
          kind: "dispute",
          tone: "danger",
          text: "The recipient disputed this delivery",
        });
      } else if (d.receiptStatus === DispatchReceiptStatus.PENDING) {
        reasons.push({
          kind: "receipt",
          tone: "warning",
          text: "Awaiting confirmation of receipt",
        });
      }
    }

    if (reasons.length === 0) continue;

    const dangerous = reasons.some((r) => r.tone === "danger");
    const severity = dangerous
      ? "critical"
      : reasons.some((r) => r.tone === "warning")
        ? "warning"
        : "info";

    rows.push({
      dispatchId: d.id,
      dispatchNumber: d.dispatchNumber,
      purpose: d.purpose,
      recipientName: d.recipientName,
      severity,
      reasons,
    });
  }

  return rows.sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      a.dispatchNumber.localeCompare(b.dispatchNumber),
  );
}

/* ── Guards (mirror DispatchService) ─────────────────────────────────────── */

export interface GuardResult {
  allowed: boolean;
  reason?: string;
}

export function canEdit(d: Pick<DispatchView, "status">): GuardResult {
  if (d.status !== DispatchStatus.DRAFT) {
    return { allowed: false, reason: "Only a draft can be edited" };
  }
  return { allowed: true };
}

export function canMarkReady(d: Pick<DispatchView, "status" | "recipientName">): GuardResult {
  if (d.status !== DispatchStatus.DRAFT) {
    return { allowed: false, reason: "Only a draft can be marked ready" };
  }
  if (!d.recipientName?.trim()) {
    return { allowed: false, reason: "Enter who is receiving the goods first" };
  }
  return { allowed: true };
}

export function canAuthorize(d: Pick<DispatchView, "status" | "authorizationRequired" | "authorizedAt">): GuardResult {
  if (d.status !== DispatchStatus.READY) {
    return { allowed: false, reason: "Only a ready dispatch can be authorized" };
  }
  if (!d.authorizationRequired) {
    return { allowed: false, reason: "This dispatch does not need authorization" };
  }
  if (d.authorizedAt) {
    return { allowed: false, reason: "Already authorized" };
  }
  return { allowed: true };
}

export function canRelease(d: Pick<DispatchView, "status" | "authorizationRequired" | "authorizedAt">): GuardResult {
  if (d.status !== DispatchStatus.READY) {
    return { allowed: false, reason: "Only a ready dispatch can be released" };
  }
  if (d.authorizationRequired && !d.authorizedAt) {
    return {
      allowed: false,
      reason: "A manager must authorize this dispatch before it is released.",
    };
  }
  return { allowed: true };
}

export function canCancel(d: Pick<DispatchView, "status">): GuardResult {
  if (d.status !== DispatchStatus.DRAFT && d.status !== DispatchStatus.READY) {
    return {
      allowed: false,
      reason: "Only a draft or ready dispatch can be cancelled. A released one is voided.",
    };
  }
  return { allowed: true };
}

export function canVoid(d: Pick<DispatchView, "status">): GuardResult {
  if (d.status !== DispatchStatus.DISPATCHED) {
    return { allowed: false, reason: "Only a released dispatch can be voided" };
  }
  return { allowed: true };
}

export function canRecordReceipt(d: Pick<DispatchView, "status">): GuardResult {
  if (d.status !== DispatchStatus.DISPATCHED) {
    return { allowed: false, reason: "Only a released dispatch can be received or disputed" };
  }
  return { allowed: true };
}

/** Advisory stock check: how many lines are short right now. */
export function shortLines(stockCheck: DispatchView["stockCheck"]): number {
  return (stockCheck ?? []).filter((l) => !l.sufficient).length;
}