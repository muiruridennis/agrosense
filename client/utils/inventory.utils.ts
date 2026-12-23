// lib/inventory.utils.ts
import {
  StockAlertSeverity,
  StockAlertType,
  StockCategory,
  StockStatus,
  StockUnit,
} from "@/types/inventory";

// ── Labels ────────────────────────────────────────────────────────────────
export const CATEGORY_LABEL: Record<StockCategory, string> = {
  [StockCategory.FEED]: "Feed",
  [StockCategory.VACCINE]: "Vaccine",
  [StockCategory.MEDICATION]: "Medication",
  [StockCategory.SUPPLEMENT]: "Supplement",
  [StockCategory.DISINFECTANT]: "Disinfectant",
  [StockCategory.LITTER]: "Litter",
  [StockCategory.PACKAGING]: "Packaging",
  [StockCategory.FUEL]: "Fuel",
  [StockCategory.CONSUMABLE]: "Consumable",
  [StockCategory.EQUIPMENT]: "Equipment",
};

export const UNIT_LABEL: Record<StockUnit, string> = {
  [StockUnit.KG]: "Kilograms (kg)",
  [StockUnit.LITRE]: "Litres (L)",
  [StockUnit.UNIT]: "Units",
  [StockUnit.DOSE]: "Doses",
  [StockUnit.BAG]: "Bags",
  [StockUnit.BOTTLE]: "Bottles",
  [StockUnit.VIAL]: "Vials",
  [StockUnit.PACKET]: "Packets",
  [StockUnit.Piece]: "Pieces",
  [StockUnit.BOX]: "Boxes",
  [StockUnit.ROLL]: "Rolls",
  [StockUnit.OTHER]: "Other",
};

export const UNIT_SHORT: Record<StockUnit, string> = {
  [StockUnit.KG]: "kg",
  [StockUnit.LITRE]: "L",
  [StockUnit.UNIT]: "units",
  [StockUnit.DOSE]: "doses",
  [StockUnit.BAG]: "bags",
  [StockUnit.BOTTLE]: "btl",
  [StockUnit.VIAL]: "vials",
  [StockUnit.PACKET]: "pkt",
  [StockUnit.Piece]: "pcs",
  [StockUnit.BOX]: "box",
  [StockUnit.ROLL]: "roll",
  [StockUnit.OTHER]: "other",
};

export const ADJUSTMENT_REASON_LABEL: Record<string, string> = {
  spoilage: "Spoilage",
  loss: "Loss",
  theft: "Theft",
  expired: "Expired",
  damaged: "Damaged",
  recount: "Recount",
  other: "Other",
};

export const ALERT_TYPE_LABEL: Record<StockAlertType, string> = {
  [StockAlertType.LOW_STOCK]: "Low stock",
  [StockAlertType.CRITICAL_STOCK]: "Critical stock",
  [StockAlertType.EXPIRY_WARNING]: "Expiry warning",
  [StockAlertType.EXPIRED]: "Expired",
  [StockAlertType.OVERSTOCK]: "Overstock",
  [StockAlertType.QUALITY_ISSUE]: "Quality issue",
};

// ── Status styling (uses your design tokens) ──────────────────────────────
export interface StatusVisual {
  label: string;
  dotClass: string;          // e.g. "status-dot online"
  badgeClass: string;        // tailwind utility classes
  textClass: string;
}

export function statusVisual(status: StockStatus): StatusVisual {
  switch (status) {
    case StockStatus.ADEQUATE:
      return {
        label: "Adequate",
        dotClass: "status-dot online",
        badgeClass: "bg-[var(--color-success-bg)] text-[var(--color-success)] border-transparent",
        textClass: "text-[var(--color-success)]",
      };
    case StockStatus.LOW:
      return {
        label: "Low",
        dotClass: "status-dot warning",
        badgeClass: "bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-transparent",
        textClass: "text-[var(--color-warning)]",
      };
    case StockStatus.CRITICAL:
      return {
        label: "Critical",
        dotClass: "status-dot danger",
        badgeClass: "bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-transparent",
        textClass: "text-[var(--color-danger)]",
      };
    case StockStatus.EXCESS:
      return {
        label: "Excess",
        dotClass: "status-dot",
        badgeClass: "bg-[var(--color-info-bg)] text-[var(--color-info)] border-transparent",
        textClass: "text-[var(--color-info)]",
      };
    default:
      return {
        label: "Unknown",
        dotClass: "status-dot",
        badgeClass: "bg-[var(--color-muted)] text-[var(--color-foreground-muted)] border-transparent",
        textClass: "text-[var(--color-foreground-muted)]",
      };
  }
}

export interface SeverityVisual {
  label: string;
  badgeClass: string;
  dotClass: string;
}

export function severityVisual(severity: StockAlertSeverity): SeverityVisual {
  switch (severity) {
    case StockAlertSeverity.CRITICAL:
      return {
        label: "Critical",
        badgeClass: "bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-transparent",
        dotClass: "status-dot danger",
      };
    case StockAlertSeverity.WARNING:
      return {
        label: "Warning",
        badgeClass: "bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-transparent",
        dotClass: "status-dot warning",
      };
    default:
      return {
        label: "Info",
        badgeClass: "bg-[var(--color-info-bg)] text-[var(--color-info)] border-transparent",
        dotClass: "status-dot",
      };
  }
}

// ── Formatting ────────────────────────────────────────────────────────────
export function formatMoney(kes: number | null | undefined): string {
  if (kes === null || kes === undefined) return "—";
  return `KES ${kes.toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMoneyShort(kes: number | null | undefined): string {
  if (kes === null || kes === undefined) return "—";
  return `KES ${Math.round(kes).toLocaleString("en-KE")}`;
}

export function formatQty(qty: number | null | undefined, unit: StockUnit): string {
  if (qty === null || qty === undefined) return "—";
  const n = qty.toLocaleString("en-KE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
  return `${n} ${UNIT_SHORT[unit]}`;
}

export function formatDaysSupply(days: number | null | undefined): string {
  if (days === null || days === undefined) return "—";
  if (days < 1) return "<1 day";
  if (days < 10) return `${days.toFixed(1)} days`;
  return `${Math.round(days)} days`;
}

export function formatPurchaseUnits(
  qty: number,
  purchaseUnit: StockUnit | null,
  unitsPerPurchaseUnit: number,
): string | null {
  if (!purchaseUnit) return null;
  const converted = qty / unitsPerPurchaseUnit;
  return `${converted.toLocaleString("en-KE", {
    maximumFractionDigits: 3,
  })} ${UNIT_SHORT[purchaseUnit]}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-KE", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.round((now - then) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604_800) return `${Math.floor(diff / 86_400)}d ago`;
  return formatDate(iso);
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}