// …/sales/components/sale-kpis.tsx
"use client";

import { Banknote, Clock, PackageCheck, TriangleAlert } from "lucide-react";
import type { ComponentType } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { SaleStatus, type SaleView } from "@/types/sales";
import { formatMoneyShort, outstandingOf } from "@/utils/sales.utils";
import type { StatusFilter } from "@/lib/sales/list";

interface Props {
  sales: SaleView[];
  onSelect: (status: StatusFilter) => void;
}

export function SaleKpis({ sales, onSelect }: Props) {
  const live = sales.filter((s) => s.status !== SaleStatus.VOIDED);
  const totalValue = live.reduce((s, x) => s + x.totalAmount, 0);
  const outstanding = live.reduce((s, x) => s + outstandingOf(x), 0);
  const creditCount = live.filter((x) => outstandingOf(x) > 0.001).length;
  const inFlight = live.filter(
    (x) => x.fulfilment?.status === "partial" || x.fulfilment?.status === "over",
  ).length;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        icon={Banknote}
        label="Sales value"
        value={formatMoneyShort(totalValue)}
        sub={`${live.length} sale${live.length === 1 ? "" : "s"}`}
      />
      <Tile
        icon={Clock}
        label="Outstanding"
        value={formatMoneyShort(outstanding)}
        sub={creditCount > 0 ? `${creditCount} on credit` : "All settled"}
        tone={outstanding > 0.001 ? "warning" : undefined}
        onClick={outstanding > 0.001 ? () => onSelect("credit") : undefined}
      />
      <Tile
        icon={PackageCheck}
        label="Deliveries in flight"
        value={String(inFlight)}
        sub={inFlight > 0 ? "Partly delivered" : "None pending"}
        tone={inFlight > 0 ? "warning" : undefined}
        onClick={inFlight > 0 ? () => onSelect("attention") : undefined}
      />
      <Tile
        icon={TriangleAlert}
        label="Needs attention"
        value={String(creditCount + inFlight)}
        sub={creditCount + inFlight > 0 ? "Review the list" : "All clear"}
        tone={creditCount + inFlight > 0 ? "danger" : undefined}
        onClick={creditCount + inFlight > 0 ? () => onSelect("attention") : undefined}
      />
    </div>
  );
}

const TONE = { danger: "text-danger", warning: "text-warning" } as const;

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
    <button
      type="button"
      onClick={onClick}
      className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {body}
    </button>
  );
}