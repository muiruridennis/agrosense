// app/dashboard/farms/[farmId]/flocks/components/FlockKpiRow.tsx
"use client";

import {
  Bird,
  Droplet,
  Egg,
  HeartPulse,
  Scale,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getCapabilities } from "../../capabilities";

interface Props {
  flock: any;
  summary: any;
}

export function FlockKpiRow({ flock, summary }: Props) {
  const capabilities = getCapabilities(flock.type);
  const hasEggs = capabilities.includes("egg_production");
  const hasGrowth = capabilities.includes("growth_tracking");

  const cards: React.ReactNode[] = [];

  /* Birds — always */
  cards.push(
    <KpiCard
      key="birds"
      icon={Bird}
      iconBg="bg-info-bg/70"
      iconText="text-info"
      label="Birds"
      value={flock.currentCount?.toLocaleString() ?? "—"}
      sub={`From ${flock.initialCount?.toLocaleString() ?? "—"} placed`}
    />,
  );

  /* Egg production — layers & kienyeji */
  if (hasEggs && summary?.production) {
    const rate = summary.production.latestProductionRatePercent;
    const avg = summary.production.avgEggsPerDay7d;

    cards.push(
      <KpiCard
        key="production"
        icon={Egg}
        iconBg="bg-production/70"
        iconText="text-production-foreground"
        label="Production rate"
        value={rate != null ? `${rate}%` : "—"}
        sub={avg != null ? `${avg} eggs/day (7d)` : "no recent data"}
        tone={
          rate == null
            ? "neutral"
            : rate >= 85
              ? "success"
              : rate >= 70
                ? "warning"
                : "danger"
        }
      />,
    );

    cards.push(
      <KpiCard
        key="eggs"
        icon={Egg}
        iconBg="bg-finance/60"
        iconText="text-finance-foreground"
        label="Total eggs"
        value={
          summary.production.totalEggsCollected?.toLocaleString() ?? "0"
        }
        sub={
          summary.production.trayBreakdown?.display ?? "no eggs yet"
        }
      />,
    );
  }

  /* Growth — broilers, layers, kienyeji */
  if (hasGrowth && summary?.growth?.available) {
    const weight = summary.growth.currentAverageWeightKg;
    const gain = summary.growth.weightGainKg;

    cards.push(
      <KpiCard
        key="weight"
        icon={Scale}
        iconBg="bg-health/60"
        iconText="text-health-foreground"
        label="Avg weight"
        value={weight != null ? `${weight} kg` : "—"}
        sub={gain != null ? `+${gain} kg since first weigh` : undefined}
      />,
    );
  }

  /* Feed — always when data exists */
  if (summary?.feed && summary.feed.feedPerBirdGramsLatest != null) {
    cards.push(
      <KpiCard
        key="feed"
        icon={Droplet}
        iconBg="bg-finance/60"
        iconText="text-finance-foreground"
        label="Feed per bird"
        value={`${summary.feed.feedPerBirdGramsLatest} g`}
        sub={
          summary.feed.totalFeedConsumedKg
            ? `${summary.feed.totalFeedConsumedKg.toLocaleString()} kg total`
            : undefined
        }
      />,
    );
  }

  /* Health — always */
  if (summary?.health) {
    const mort = summary.health.mortalityPercent;
    const survival = summary.health.survivalRatePercent;

    cards.push(
      <KpiCard
        key="health"
        icon={HeartPulse}
        iconBg="bg-danger-bg/70"
        iconText="text-danger"
        label="Mortality"
        value={mort != null ? `${mort}%` : "—"}
        sub={
          survival != null ? `${survival}% survival` : undefined
        }
        tone={
          mort == null
            ? "neutral"
            : mort < 2
              ? "success"
              : mort < 4
                ? "warning"
                : "danger"
        }
      />,
    );
  }

  /* Records logged */
  if (summary?.recordsLogged != null) {
    cards.push(
      <KpiCard
        key="records"
        icon={TrendingUp}
        iconBg="bg-background-subtle"
        iconText="text-foreground-subtle"
        label="Records logged"
        value={String(summary.recordsLogged)}
        sub={summary.recordsLogged === 1 ? "1 day" : `${summary.recordsLogged} days`}
      />,
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {cards}
    </div>
  );
}

/* ── Card ──────────────────────────────────────────────────── */

function KpiCard({
  icon: Icon,
  iconBg,
  iconText,
  label,
  value,
  sub,
  tone = "neutral",
}: {
  icon: React.ElementType;
  iconBg: string;
  iconText: string;
  label: string;
  value: string;
  sub?: string;
  tone?: "neutral" | "success" | "warning" | "danger";
}) {
  const valueColor =
    tone === "success"
      ? "text-success"
      : tone === "warning"
        ? "text-warning"
        : tone === "danger"
          ? "text-danger"
          : "text-foreground";

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
            iconBg,
            iconText,
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
        </div>
        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
          {label}
        </p>
      </div>
      <div>
        <p
          className={cn(
            "text-[20px] font-bold leading-none tabular-nums tracking-[-0.02em]",
            valueColor,
          )}
        >
          {value}
        </p>
        {sub && (
          <p className="mt-1 line-clamp-2 text-[10.5px] text-foreground-subtle">
            {sub}
          </p>
        )}
      </div>
    </div>
  );
}