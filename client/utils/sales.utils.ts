// utils/sales.utils.ts
// Formatting + labels for Sales. Not Inventory's utils — different domain.
import {
  AckMethod,
  AckStatus,
  FulfilmentStatus,
  PaymentTerms,
  SaleCategory,
  SalePaymentMethod,
  SaleStatus,
  SaleUnit,
  SettlementStatus,
  type SaleFulfilment,
  type SaleView,
} from "@/types/sales";

 export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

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

/** 2026-11-16 → 16 Nov 2026. Pure string maths, no timezone surprises. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "—";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** KES 12,345.50 */
export function formatMoney(n: number | null | undefined): string {
  return `KES ${(n ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** KES 12.3k (compact, for KPI tiles) */
export function formatMoneyShort(n: number | null | undefined): string {
  const v = n ?? 0;
  if (Math.abs(v) >= 1_000_000) return `KES ${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000) return `KES ${(v / 1_000).toFixed(1)}k`;
  return `KES ${v.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function formatQty(n: number, unit?: SaleUnit | null): string {
  const v = n.toLocaleString("en-US", { maximumFractionDigits: 3 });
  return unit ? `${v} ${unit}` : v;
}

// ── Labels ────────────────────────────────────────────────────────────────
export const CATEGORY_LABEL: Record<SaleCategory, string> = {
  [SaleCategory.EGGS]: "Eggs",
  [SaleCategory.BROILERS]: "Broilers",
  [SaleCategory.BREEDING_STOCK]: "Breeding stock",
  [SaleCategory.LIVE_BIRDS]: "Live birds",
  [SaleCategory.MILK]: "Milk",
  [SaleCategory.CALVES]: "Calves",
  [SaleCategory.CULLED_ANIMALS]: "Culled animals",
  [SaleCategory.MEAT]: "Meat",
  [SaleCategory.BREEDING_ANIMALS]: "Breeding animals",
  [SaleCategory.WOOL]: "Wool",
  [SaleCategory.CROP]: "Crop",
  [SaleCategory.MAIZE]: "Maize",
  [SaleCategory.BEANS]: "Beans",
  [SaleCategory.VEGETABLES]: "Vegetables",
  [SaleCategory.BYPRODUCTS]: "Byproducts",
  [SaleCategory.MISC]: "Misc",
};

export const UNIT_LABEL: Record<SaleUnit, string> = {
  [SaleUnit.TRAY]: "Tray",
  [SaleUnit.EGG]: "Egg",
  [SaleUnit.BIRD]: "Bird",
  [SaleUnit.KG]: "Kg",
  [SaleUnit.LITRE]: "Litre",
  [SaleUnit.BAG]: "Bag",
  [SaleUnit.UNIT]: "Unit",
};

export const TERMS_LABEL: Record<PaymentTerms, string> = {
  [PaymentTerms.CASH]: "Paid in full",
  [PaymentTerms.CREDIT]: "Credit",
};

export const STATUS_LABEL: Record<SaleStatus, string> = {
  [SaleStatus.CONFIRMED]: "Confirmed",
  [SaleStatus.VOIDED]: "Voided",
};

export const METHOD_LABEL: Record<SalePaymentMethod, string> = {
  [SalePaymentMethod.CASH]: "Cash",
  [SalePaymentMethod.MPESA]: "M-Pesa",
  [SalePaymentMethod.BANK]: "Bank transfer",
  [SalePaymentMethod.OTHER]: "Other",
};

export const SETTLEMENT_LABEL: Record<SettlementStatus, string> = {
  pending: "Posting…",
  unpaid: "Unpaid",
  partial: "Part paid",
  paid: "Paid",
  voided: "Voided",
};

export const FULFILMENT_LABEL: Record<FulfilmentStatus, string> = {
  none: "Not dispatched",
  partial: "Partly delivered",
  complete: "Delivered",
  over: "Over-delivered",
};

export const ACK_METHOD_LABEL: Record<AckMethod, string> = {
  [AckMethod.SMS_CODE]: "SMS code",
  [AckMethod.MANUAL]: "Manual (attested)",
};

export const ACK_STATUS_LABEL: Record<AckStatus, string> = {
  [AckStatus.PENDING]: "Waiting for code",
  [AckStatus.CONFIRMED]: "Confirmed",
  [AckStatus.REPLACED]: "Replaced",
  [AckStatus.FAILED]: "Failed",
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

export const settlementTone = (s?: SettlementStatus | null): BadgeTone => {
  switch (s) {
    case "paid":
      return "success";
    case "partial":
      return "warning";
    case "unpaid":
      return "danger";
    case "voided":
      return "neutral";
    default:
      return "info"; // pending
  }
};

export const fulfilmentTone = (f?: SaleFulfilment | null): BadgeTone => {
  switch (f?.status) {
    case "complete":
      return "success";
    case "partial":
      return "warning";
    case "over":
      return "danger";
    default:
      return "neutral";
  }
};

// ── Derived helpers ───────────────────────────────────────────────────────
/** Effective fulfilment status even when the server returned null (Dispatch not installed). */
export const fulfilmentOf = (
  sale: Pick<SaleView, "fulfilment">,
): FulfilmentStatus => sale.fulfilment?.status ?? "none";

/** Was the sale paid in full? Prefers Finance's settlement when present. */
export const isPaidInFull = (
  sale: Pick<SaleView, "settlement" | "terms">,
): boolean =>
  sale.settlement
    ? sale.settlement.status === "paid"
    : sale.terms === PaymentTerms.CASH;

/** Outstanding balance, from Finance when available, else derived from terms. */
export const outstandingOf = (
  sale: Pick<SaleView, "settlement" | "totalAmount" | "terms">,
): number =>
  sale.settlement
    ? sale.settlement.outstanding
    : sale.terms === PaymentTerms.CASH
      ? 0
      : sale.totalAmount;

export const FARM_TIMEZONE = "Africa/Nairobi";

export function todayISO(timeZone: string = FARM_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Whole days from `fromISO` to `toISO` (negative if `toISO` is earlier). */
export function daysBetweenISO(fromISO: string, toISO: string): number {
  return Math.round(
    (Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) /
      86_400_000,
  );
}
