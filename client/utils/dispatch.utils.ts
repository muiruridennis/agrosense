// utils/dispatch.utils.ts
import {
  DispatchAuthorizationReason,
  DispatchAuditAction,
  DispatchPurpose,
  DispatchReceiptStatus,
  DispatchStatus,
  type DispatchView,
} from "@/types/dispatch";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "—";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Nairobi",
  }).format(d);
}

export function formatQty(
  n: number | null | undefined,
  unit?: string | null,
): string {
  const v = (n ?? 0).toLocaleString("en-US", { maximumFractionDigits: 3 });
  return unit ? `${v} ${unit}` : v;
}

/** Today as a farm-local calendar date, YYYY-MM-DD. */
export function todayISO(timeZone = "Africa/Nairobi"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// ── Labels ────────────────────────────────────────────────────────────────
export const PURPOSE_LABEL: Record<DispatchPurpose, string> = {
  [DispatchPurpose.SALE]: "Sale",
  [DispatchPurpose.SAMPLE]: "Sample",
  [DispatchPurpose.INTERNAL_USE]: "Internal use",
  [DispatchPurpose.DONATION]: "Donation",
  [DispatchPurpose.OTHER]: "Other",
};

export const STATUS_LABEL: Record<DispatchStatus, string> = {
  [DispatchStatus.DRAFT]: "Draft",
  [DispatchStatus.READY]: "Ready",
  [DispatchStatus.DISPATCHED]: "Dispatched",
  [DispatchStatus.CANCELLED]: "Cancelled",
  [DispatchStatus.VOIDED]: "Voided",
};

export const RECEIPT_LABEL: Record<DispatchReceiptStatus, string> = {
  [DispatchReceiptStatus.PENDING]: "Awaiting receipt",
  [DispatchReceiptStatus.RECEIVED]: "Received",
  [DispatchReceiptStatus.DISPUTED]: "Disputed",
};

export const AUTH_REASON_LABEL: Record<DispatchAuthorizationReason, string> = {
  [DispatchAuthorizationReason.NON_SALE_PURPOSE]: "Non-sale purpose",
  [DispatchAuthorizationReason.OVER_DELIVERY]: "More than was sold",
};

export const AUDIT_ACTION_LABEL: Record<DispatchAuditAction, string> = {
  [DispatchAuditAction.CREATED]: "Created",
  [DispatchAuditAction.UPDATED]: "Updated",
  [DispatchAuditAction.MARKED_READY]: "Marked ready",
  [DispatchAuditAction.AUTHORIZED]: "Authorized",
  [DispatchAuditAction.DISPATCHED]: "Released",
  [DispatchAuditAction.CANCELLED]: "Cancelled",
  [DispatchAuditAction.VOIDED]: "Voided",
  [DispatchAuditAction.RECEIPT_CONFIRMED]: "Receipt confirmed",
  [DispatchAuditAction.RECEIPT_DISPUTED]: "Receipt disputed",
};

// ── Badge tones ───────────────────────────────────────────────────────────
export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";
export const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  neutral: "bg-muted text-foreground-muted border-transparent",
  success: "bg-success-bg text-success border-transparent",
  warning: "bg-warning-bg text-warning border-transparent",
  danger: "bg-danger-bg text-danger border-transparent",
  info: "bg-info-bg text-info border-transparent",
};

export const statusTone = (s: DispatchStatus): BadgeTone => {
  switch (s) {
    case DispatchStatus.DRAFT:
      return "neutral";
    case DispatchStatus.READY:
      return "info";
    case DispatchStatus.DISPATCHED:
      return "success";
    case DispatchStatus.CANCELLED:
      return "neutral";
    case DispatchStatus.VOIDED:
      return "danger";
  }
};

export const receiptTone = (r: DispatchReceiptStatus | null): BadgeTone => {
  switch (r) {
    case DispatchReceiptStatus.RECEIVED:
      return "success";
    case DispatchReceiptStatus.DISPUTED:
      return "danger";
    case DispatchReceiptStatus.PENDING:
      return "warning";
    default:
      return "neutral";
  }
};

// ── Derived helpers ───────────────────────────────────────────────────────
export const isOpen = (d: Pick<DispatchView, "status">): boolean =>
  d.status === DispatchStatus.DRAFT ||
  d.status === DispatchStatus.READY ||
  d.status === DispatchStatus.DISPATCHED;

/** A dispatch awaiting a manager's authorization before it can be released. */
export const needsAuthorization = (
  d: Pick<DispatchView, "status" | "authorizationRequired" | "authorizedAt">,
): boolean =>
  d.status === DispatchStatus.READY &&
  d.authorizationRequired &&
  !d.authorizedAt;
