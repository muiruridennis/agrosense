// …/inventory/components/inventory-kpis.tsx
//
// Replaces SummaryCards. Same data, but each tile answers "so what?" — the
// counts that need action are clickable and take you to them.
"use client";

import { AlertOctagon, Bell, CalendarClock, Wallet } from "lucide-react";
import type { ComponentType } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatMoneyShort } from "@/utils/inventory.utils";
import type { StockStatusSummary } from "@/types/inventory";

export type KpiKey = "reorder" | "expiry" | "alerts";

interface Props {
  summary?: StockStatusSummary;
  activeAlerts: number;
  onSelect: (key: KpiKey) => void;
}

export function InventoryKpis({ summary, activeAlerts, onSelect }: Props) {
  const reorder = (summary?.lowStock ?? 0) + (summary?.criticalStock ?? 0);
  const critical = summary?.criticalStock ?? 0;
  const lots = summary?.itemsNearingExpiry ?? [];
  const expired = lots.filter((l) => l.daysUntilExpiry < 0).length;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        icon={Wallet}
        label="Stock value"
        value={formatMoneyShort(summary?.totalStockValue ?? 0)}
        sub={`${summary?.totalItems ?? 0} items`}
      />
      <Tile
        icon={AlertOctagon}
        label="Need reordering"
        value={String(reorder)}
        sub={critical > 0 ? `${critical} critical` : "None critical"}
        tone={critical > 0 ? "danger" : reorder > 0 ? "warning" : undefined}
        onClick={reorder > 0 ? () => onSelect("reorder") : undefined}
      />
      <Tile
        icon={CalendarClock}
        label="Batches expiring"
        value={String(lots.length)}
        sub={expired > 0 ? `${expired} already expired` : "Within 14 days"}
        tone={expired > 0 ? "danger" : lots.length > 0 ? "warning" : undefined}
        onClick={lots.length > 0 ? () => onSelect("expiry") : undefined}
      />
      <Tile
        icon={Bell}
        label="Open alerts"
        value={String(activeAlerts)}
        sub={activeAlerts > 0 ? "Need a response" : "All clear"}
        tone={activeAlerts > 0 ? "warning" : undefined}
        onClick={activeAlerts > 0 ? () => onSelect("alerts") : undefined}
      />
    </div>
  );
}

const TONE = {
  danger: "text-danger",
  warning: "text-warning",
} as const;

function Tile({
  icon: Icon,
  label,
  value,
  sub,
  tone,
  onClick,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  tone?: keyof typeof TONE;
  onClick?: () => void;
}) {
  const body = (
    <Card
      className={cn(
        "p-4 text-left transition-colors",
        onClick && "hover:border-border-strong hover:bg-background-subtle",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
          {label}
        </p>
        <Icon className={cn("size-4 shrink-0", tone ? TONE[tone] : "text-foreground-subtle")} />
      </div>
      <p className={cn("mt-2 text-2xl font-semibold tabular-nums", tone && TONE[tone])}>
        {value}
      </p>
      <p className="mt-0.5 text-xs text-foreground-subtle">{sub}</p>
    </Card>
  );

  if (!onClick) return body;
  return (
    <button type="button" onClick={onClick} className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {body}
    </button>
  );
}