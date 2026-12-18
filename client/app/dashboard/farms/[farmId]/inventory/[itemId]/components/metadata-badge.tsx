"use client";

import {
  Archive,
  RefreshCw,
  ShoppingCart,
  ClipboardList,
  Hand,
  HeartPulse,
  Syringe,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StockAdjustmentReason, StockLotSource } from "@/types/inventory";
export { MetadataBadge };

import { StockConsumptionSource } from "@/types/inventory";

type Tone = "neutral" | "danger" | "warning" | "info" | "success";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-muted text-foreground-muted border-transparent",
  danger: "bg-danger-bg text-danger border-transparent",
  warning: "bg-warning-bg text-warning border-transparent",
  info: "bg-info-bg text-info border-transparent",
  success: "bg-success-bg text-success border-transparent",
};

interface MetadataBadgeProps {
  tone: Tone;
  label: string;
  icon?: LucideIcon;
  className?: string;
}

function MetadataBadge({
  tone,
  label,
  icon: Icon,
  className = "",
}: MetadataBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {Icon && <Icon className="size-3" />}
      {label}
    </Badge>
  );
}

// ── Adjustment reason ───────────────────────────────────────────────────────

const ADJUSTMENT_TONE: Record<StockAdjustmentReason, Tone> = {
  [StockAdjustmentReason.SPOILAGE]: "danger",
  [StockAdjustmentReason.LOSS]: "warning",
  [StockAdjustmentReason.THEFT]: "danger",
  [StockAdjustmentReason.EXPIRED]: "warning",
  [StockAdjustmentReason.DAMAGED]: "danger",
  [StockAdjustmentReason.RECOUNT]: "info",
  [StockAdjustmentReason.OTHER]: "neutral",
};

const ADJUSTMENT_LABEL: Record<StockAdjustmentReason, string> = {
  [StockAdjustmentReason.SPOILAGE]: "Spoilage",
  [StockAdjustmentReason.LOSS]: "Loss",
  [StockAdjustmentReason.THEFT]: "Theft",
  [StockAdjustmentReason.EXPIRED]: "Expired",
  [StockAdjustmentReason.DAMAGED]: "Damaged",
  [StockAdjustmentReason.RECOUNT]: "Recount",
  [StockAdjustmentReason.OTHER]: "Other",
};

export function AdjustmentReasonBadge({
  reason,
}: {
  reason: StockAdjustmentReason;
}) {
  return (
    <MetadataBadge
      tone={ADJUSTMENT_TONE[reason] ?? "neutral"}
      label={ADJUSTMENT_LABEL[reason] ?? reason}
    />
  );
}

// ── Lot source ──────────────────────────────────────────────────────────────

const LOT_SOURCE_TONE: Record<StockLotSource, Tone> = {
  [StockLotSource.PURCHASE]: "info",
  [StockLotSource.ADJUSTMENT]: "warning",
};

const LOT_SOURCE_LABEL: Record<StockLotSource, string> = {
  [StockLotSource.PURCHASE]: "Purchase",
  [StockLotSource.ADJUSTMENT]: "Recount",
};

const LOT_SOURCE_ICON: Record<StockLotSource, LucideIcon> = {
  [StockLotSource.PURCHASE]: ShoppingCart,
  [StockLotSource.ADJUSTMENT]: RefreshCw,
};

export function LotSourceBadge({ source }: { source: StockLotSource }) {
  return (
    <MetadataBadge
      tone={LOT_SOURCE_TONE[source] ?? "neutral"}
      label={LOT_SOURCE_LABEL[source] ?? source}
      icon={LOT_SOURCE_ICON[source]}
    />
  );
}
// ── Consumption source ──────────────────────────────────────────────────────

const CONSUMPTION_SOURCE_TONE: Record<StockConsumptionSource, Tone> = {
  [StockConsumptionSource.MANUAL]: "neutral",
  [StockConsumptionSource.FLOCK_RECORD]: "info",
  [StockConsumptionSource.HEALTH_EVENT]: "warning",
  [StockConsumptionSource.VACCINATION]: "success",
};

const CONSUMPTION_SOURCE_LABEL: Record<StockConsumptionSource, string> = {
  [StockConsumptionSource.MANUAL]: "Manual",
  [StockConsumptionSource.FLOCK_RECORD]: "Flock record",
  [StockConsumptionSource.HEALTH_EVENT]: "Health event",
  [StockConsumptionSource.VACCINATION]: "Vaccination",
};

const CONSUMPTION_SOURCE_ICON: Record<StockConsumptionSource, LucideIcon> = {
  [StockConsumptionSource.MANUAL]: Hand,
  [StockConsumptionSource.FLOCK_RECORD]: ClipboardList,
  [StockConsumptionSource.HEALTH_EVENT]: HeartPulse,
  [StockConsumptionSource.VACCINATION]: Syringe,
};

export function ConsumptionSourceBadge({
  source,
}: {
  source: StockConsumptionSource;
}) {
  return (
    <MetadataBadge
      tone={CONSUMPTION_SOURCE_TONE[source] ?? "neutral"}
      label={CONSUMPTION_SOURCE_LABEL[source] ?? source}
      icon={CONSUMPTION_SOURCE_ICON[source]}
    />
  );
}
