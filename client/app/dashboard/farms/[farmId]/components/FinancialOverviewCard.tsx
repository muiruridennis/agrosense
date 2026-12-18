// app/dashboard/farms/[farmId]/components/FinancialOverviewCard.tsx
"use client";

import {
  BarChart3,
  CheckCircle2,
  Droplet,
  Receipt,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TONE_TEXT, deltaTone } from "./helpers";

interface Metric {
  label: string;
  value: string;
  delta: number;
  invert?: boolean;
  icon: React.ElementType;
}

interface Props {
  revenue: number;
  feedCost: number;
  operatingCost: number;
  netProfit: number;
  deltas?: {
    revenue: number;
    feedCost: number;
    operatingCost: number;
    netProfit: number;
  };
  marginPct: number;
  priorMarginPct: number;
}

export function FinancialOverviewCard({
  revenue,
  feedCost,
  operatingCost,
  netProfit,
  deltas = { revenue: 12, feedCost: -6, operatingCost: -4, netProfit: 18 },
  marginPct,
  priorMarginPct,
}: Props) {
  const metrics: Metric[] = [
    {
      label: "Revenue",
      value: `$${revenue.toLocaleString()}`,
      delta: deltas.revenue,
      icon: BarChart3,
    },
    {
      label: "Feed Cost",
      value: `$${feedCost.toLocaleString()}`,
      delta: deltas.feedCost,
      invert: true,
      icon: Droplet,
    },
    {
      label: "Operating Cost",
      value: `$${operatingCost.toLocaleString()}`,
      delta: deltas.operatingCost,
      invert: true,
      icon: Receipt,
    },
    {
      label: "Net Profit",
      value: `$${netProfit.toLocaleString()}`,
      delta: deltas.netProfit,
      icon: Wallet,
    },
  ];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <h3 className="text-[12.5px] font-bold tracking-[-0.01em] text-foreground">
          Financial Overview
        </h3>
        <button
          type="button"
          className="rounded-md border border-border bg-background px-2 py-1 text-[10.5px] font-medium text-foreground-muted hover:bg-background-subtle"
        >
          This Week
        </button>
      </div>

      <div className="grid flex-1 grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
        {metrics.map((m) => {
          const Icon = m.icon;
          const tone = deltaTone(m.delta, m.invert);
          const positive = m.delta > 0;
          return (
            <div key={m.label} className="p-4">
              <div className="flex items-center gap-1.5 text-foreground-subtle">
                <Icon className="h-3 w-3" />
                <p className="text-[10px] font-bold uppercase tracking-[0.1em]">
                  {m.label}
                </p>
              </div>
              <p className="mt-2 text-[18px] font-bold tabular-nums tracking-[-0.02em] text-foreground">
                {m.value}
              </p>
              <p
                className={cn(
                  "mt-1 text-[11px] font-semibold tabular-nums",
                  TONE_TEXT[tone],
                )}
              >
                {positive ? "↑" : "↓"} {Math.abs(m.delta)}%
              </p>
            </div>
          );
        })}
      </div>

      <div className="border-t border-border px-5 py-3">
        <div className="flex items-center gap-2 rounded-lg bg-success-bg/60 px-3 py-2 text-[11.5px] font-semibold text-success">
          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.4} />
          Your profit margin is {marginPct.toFixed(1)}% this week, up from{" "}
          {priorMarginPct.toFixed(1)}% last week.
        </div>
      </div>
    </div>
  );
}