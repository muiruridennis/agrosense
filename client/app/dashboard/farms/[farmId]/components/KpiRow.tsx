// app/dashboard/farms/[farmId]/components/KpiRow.tsx
"use client";

import {
  Bird,
  Droplet,
  Egg,
  HeartPulse,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { deltaTone, TONE_TEXT, type Tone } from "./helpers";
import { Sparkline } from "./Sparkline";

interface Kpi {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // percentage, signed
  deltaLabel?: string;
  sparkData: number[];
  tone?: Tone;
  invertDelta?: boolean;
  icon: React.ElementType;
  iconBg: string;
  iconText: string;
}

interface Props {
  birds: { total: number; delta: number; spark: number[] };
  eggs: { total: number; delta: number; spark: number[] };
  mortality: { rate: number; delta: number; spark: number[] };
  feed: { totalKg: number; delta: number; spark: number[] };
  fcr: { ratio: number; delta: number; spark: number[] };
}

export function KpiRow({ birds, eggs, mortality, feed, fcr }: Props) {
  const kpis: Kpi[] = [
    {
      id: "birds",
      label: "Total Birds",
      value: birds.total.toLocaleString(),
      unit: "birds",
      delta: birds.delta,
      sparkData: birds.spark,
      icon: Bird,
      iconBg: "bg-info-bg/70",
      iconText: "text-info",
    },
    {
      id: "eggs",
      label: "Egg Production",
      value: eggs.total.toLocaleString(),
      unit: "eggs/day",
      delta: eggs.delta,
      sparkData: eggs.spark,
      icon: Egg,
      iconBg: "bg-production/70",
      iconText: "text-production-foreground",
    },
    {
      id: "mortality",
      label: "Mortality",
      value: `${mortality.rate.toFixed(1)}%`,
      unit: "rate",
      delta: mortality.delta,
      sparkData: mortality.spark,
      invertDelta: true,
      icon: HeartPulse,
      iconBg: "bg-danger-bg/70",
      iconText: "text-danger",
    },
    {
      id: "feed",
      label: "Feed Consumption",
      value: `${feed.totalKg.toLocaleString()} kg`,
      unit: "this week",
      delta: feed.delta,
      sparkData: feed.spark,
      icon: Droplet,
      iconBg: "bg-finance/60",
      iconText: "text-finance-foreground",
    },
    {
      id: "fcr",
      label: "FCR",
      value: fcr.ratio.toFixed(2),
      unit: "kg/kg",
      delta: fcr.delta,
      invertDelta: true,
      sparkData: fcr.spark,
      icon: Scale,
      iconBg: "bg-health/60",
      iconText: "text-health-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {kpis.map((k) => (
        <KpiCard key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = kpi.icon;
  const tone = deltaTone(kpi.delta, kpi.invertDelta);
  const positive = kpi.delta > 0;
  const deltaText = `${positive ? "+" : ""}${kpi.delta.toFixed(1)}%`;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            kpi.iconBg,
            kpi.iconText,
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </div>
        <p className="text-[11px] font-semibold text-foreground-muted">
          {kpi.label}
        </p>
      </div>

      <div>
        <p className="text-[22px] font-bold leading-none tabular-nums tracking-[-0.03em] text-foreground">
          {kpi.value}
        </p>
        {kpi.unit && (
          <p className="mt-1 text-[11px] text-foreground-subtle">{kpi.unit}</p>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <div>
          <p
            className={cn(
              "inline-flex items-center gap-1 text-[11.5px] font-semibold tabular-nums",
              TONE_TEXT[tone],
            )}
          >
            {positive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {deltaText}
          </p>
          <p className="mt-0.5 text-[10px] text-foreground-subtle">
            vs. last week
          </p>
        </div>
        <Sparkline data={kpi.sparkData} tone={tone} width={80} height={26} />
      </div>
    </div>
  );
}