// utils/finance.utils.ts
import {
  CostCategory,
  CostEntryType,
  FinanceUnit,
  InsightConfidence,
  InsightSeverity,
  PaymentMethod,
  PaymentStatus,
  RevenueCategory,
} from "@/types/finance";

// ── Labels ────────────────────────────────────────────────────────────────
export const COST_CATEGORY_LABEL: Record<CostCategory, string> = {
  [CostCategory.FEED]: "Feed",
  [CostCategory.DAY_OLD_CHICKS]: "Day-old chicks",
  [CostCategory.VACCINE]: "Vaccine",
  [CostCategory.MEDICATION]: "Medication",
  [CostCategory.SUPPLEMENT]: "Supplement",
  [CostCategory.LITTER]: "Litter",
  [CostCategory.FUEL]: "Fuel",
  [CostCategory.PACKAGING]: "Packaging",
  [CostCategory.LABOR]: "Labour",
  [CostCategory.UTILITIES]: "Utilities",
  [CostCategory.TRANSPORT]: "Transport",
  [CostCategory.REPAIRS]: "Repairs",
  [CostCategory.CLEANING]: "Cleaning",
  [CostCategory.OTHER]: "Other",
};

export const REVENUE_CATEGORY_LABEL: Record<RevenueCategory, string> = {
  [RevenueCategory.EGGS]: "Eggs",
  [RevenueCategory.BROILERS]: "Broilers",
  [RevenueCategory.BREEDING_STOCK]: "Breeding stock",
  [RevenueCategory.LIVE_BIRDS]: "Live birds",
  [RevenueCategory.MILK]: "Milk",
  [RevenueCategory.CALVES]: "Calves",
  [RevenueCategory.CULLED_ANIMALS]: "Culled animals",
  [RevenueCategory.MEAT]: "Meat",
  [RevenueCategory.BREEDING_ANIMALS]: "Breeding animals",
  [RevenueCategory.WOOL]: "Wool",
  [RevenueCategory.CROP]: "Crop",
  [RevenueCategory.MAIZE]: "Maize",
  [RevenueCategory.BEANS]: "Beans",
  [RevenueCategory.VEGETABLES]: "Vegetables",
  [RevenueCategory.BYPRODUCTS]: "By-products",
  [RevenueCategory.MISC]: "Miscellaneous",
};

export const UNIT_LABEL: Record<FinanceUnit, string> = {
  [FinanceUnit.TRAY]: "Trays",
  [FinanceUnit.EGG]: "Eggs",
  [FinanceUnit.BIRD]: "Birds",
  [FinanceUnit.KG]: "Kilograms",
  [FinanceUnit.LITRE]: "Litres",
  [FinanceUnit.BAG]: "Bags",
  [FinanceUnit.UNIT]: "Units",
  [FinanceUnit.DOSE]: "Doses",
  [FinanceUnit.DAY]: "Days",
  [FinanceUnit.MONTH]: "Months",
};

export const UNIT_SHORT: Record<FinanceUnit, string> = {
  [FinanceUnit.TRAY]: "trays",
  [FinanceUnit.EGG]: "eggs",
  [FinanceUnit.BIRD]: "birds",
  [FinanceUnit.KG]: "kg",
  [FinanceUnit.LITRE]: "L",
  [FinanceUnit.BAG]: "bags",
  [FinanceUnit.UNIT]: "units",
  [FinanceUnit.DOSE]: "doses",
  [FinanceUnit.DAY]: "days",
  [FinanceUnit.MONTH]: "months",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: "Cash",
  [PaymentMethod.MPESA]: "M-Pesa",
  [PaymentMethod.BANK]: "Bank",
  [PaymentMethod.OTHER]: "Other",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  [PaymentStatus.UNPAID]: "Unpaid",
  [PaymentStatus.PARTIAL]: "Partial",
  [PaymentStatus.PAID]: "Paid",
};

export const COST_ENTRY_TYPE_LABEL: Record<CostEntryType, string> = {
  [CostEntryType.EXPENSE]: "Expense",
  [CostEntryType.STOCK_PURCHASE]: "Stock purchase",
  [CostEntryType.STOCK_USAGE]: "Stock usage",
};

export const SEVERITY_LABEL: Record<InsightSeverity, string> = {
  [InsightSeverity.INFO]: "Info",
  [InsightSeverity.WATCH]: "Watch",
  [InsightSeverity.WARNING]: "Warning",
  [InsightSeverity.CRITICAL]: "Critical",
};

export const CONFIDENCE_LABEL: Record<InsightConfidence, string> = {
  [InsightConfidence.HIGH]: "High confidence",
  [InsightConfidence.MEDIUM]: "Medium confidence",
  [InsightConfidence.LOW]: "Low confidence",
};

// ── Formatting ────────────────────────────────────────────────────────────
export function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  if (Math.abs(n) >= 1_000_000) {
    return `KES ${(n / 1_000_000).toFixed(2)}M`;
  }
  return `KES ${Math.round(n).toLocaleString("en-KE")}`;
}

export function formatMoneyPrecise(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `KES ${n.toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatSignedMoney(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  const sign = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sign}${formatMoney(Math.abs(n))}`;
}

export function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `${n.toFixed(1)}%`;
}

export function formatPctChange(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  const sign = n > 0 ? "▲" : n < 0 ? "▼" : "";
  return `${sign} ${Math.abs(n).toFixed(1)}%`;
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

export function formatQty(
  qty: number | null | undefined,
  unit: FinanceUnit | null | undefined,
): string {
  if (qty === null || qty === undefined) return "—";
  const n = qty.toLocaleString("en-KE", { maximumFractionDigits: 2 });
  return unit ? `${n} ${UNIT_SHORT[unit]}` : n;
}

// ── Date ranges ───────────────────────────────────────────────────────────
function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export type PeriodPreset =
  | "this_month"
  | "last_month"
  | "last_30_days"
  | "last_90_days"
  | "this_year";

export function periodRange(preset: PeriodPreset): {
  from: string;
  to: string;
} {
  const now = new Date();
  const today = isoDate(now);

  switch (preset) {
    case "this_month": {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: isoDate(from), to: today };
    }
    case "last_month": {
      const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const to = new Date(now.getFullYear(), now.getMonth(), 0);
      return { from: isoDate(from), to: isoDate(to) };
    }
    case "last_30_days": {
      const from = new Date(now);
      from.setDate(from.getDate() - 29);
      return { from: isoDate(from), to: today };
    }
    case "last_90_days": {
      const from = new Date(now);
      from.setDate(from.getDate() - 89);
      return { from: isoDate(from), to: today };
    }
    case "this_year": {
      const from = new Date(now.getFullYear(), 0, 1);
      return { from: isoDate(from), to: today };
    }
  }
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// ── Visuals ───────────────────────────────────────────────────────────────
export function severityVisual(severity: InsightSeverity) {
  switch (severity) {
    case InsightSeverity.CRITICAL:
      return {
        badgeClass: "bg-danger-bg text-danger border-transparent",
        dotClass: "status-dot danger",
        iconClass: "text-danger",
      };
    case InsightSeverity.WARNING:
      return {
        badgeClass: "bg-warning-bg text-warning border-transparent",
        dotClass: "status-dot warning",
        iconClass: "text-warning",
      };
    case InsightSeverity.WATCH:
      return {
        badgeClass: "bg-warning-bg text-warning border-transparent opacity-80",
        dotClass: "status-dot warning",
        iconClass: "text-warning",
      };
    default:
      return {
        badgeClass: "bg-info-bg text-info border-transparent",
        dotClass: "status-dot",
        iconClass: "text-info",
      };
  }
}

export function paymentStatusBadge(status: PaymentStatus | null) {
  if (!status)
    return {
      label: "Non-cash",
      className: "bg-muted text-foreground-muted border-transparent",
    };
  switch (status) {
    case PaymentStatus.PAID:
      return {
        label: "Paid",
        className: "bg-success-bg text-success border-transparent",
      };
    case PaymentStatus.PARTIAL:
      return {
        label: "Partial",
        className: "bg-warning-bg text-warning border-transparent",
      };
    default:
      return {
        label: "Unpaid",
        className: "bg-danger-bg text-danger border-transparent",
      };
  }
}

export function budgetStatusVisual(status: "on_track" | "watch" | "over") {
  switch (status) {
    case "over":
      return {
        label: "Over",
        className: "bg-danger-bg text-danger border-transparent",
      };
    case "watch":
      return {
        label: "Watch",
        className: "bg-warning-bg text-warning border-transparent",
      };
    default:
      return {
        label: "On track",
        className: "bg-success-bg text-success border-transparent",
      };
  }
}
