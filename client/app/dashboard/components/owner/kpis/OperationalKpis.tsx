// app/dashboard/components/owner/kpis/OperationalKpis.tsx

"use client";

import {
  Bird,
  Egg,
  HeartPulse,
  Wheat,
  Target,
  TriangleAlert,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { OwnerKpis } from "./deriveOwnerKpis";

type KpiColor = "amber" | "rose" | "sky" | "violet" | "emerald";

interface KpiDefinition {
  id: string;

  question: string;

  label: string;

  value: string;

  subValue?: string;

  badge?: {
    text: string;
    tone: "emerald" | "amber" | "rose";
  };

  icon: React.ElementType;

  color: KpiColor;
}

interface OperationalKpisProps {
  kpis: OwnerKpis;
  isPortfolio: boolean;
}

function formatNumber(value: number | null, digits = 1): string {
  if (value == null) {
    return "—";
  }

  return value.toFixed(digits);
}

function buildKpis(kpis: OwnerKpis, isPortfolio: boolean): KpiDefinition[] {
  const healthBadge =
    kpis.healthStatus === "healthy"
      ? {
          text: "Healthy",
          tone: "emerald" as const,
        }
      : kpis.healthStatus === "watch"
        ? {
            text: "Needs attention",
            tone: "amber" as const,
          }
        : {
            text: "Critical",
            tone: "rose" as const,
          };

  return [
    {
      id: "active-birds",

      question: "How many birds are currently in operation?",

      label: isPortfolio ? "Active Birds · All Farms" : "Active Birds",

      value: kpis.activeBirds.toLocaleString(),

      subValue:
        kpis.actionableInsights > 0
          ? `${kpis.actionableInsights} action${
              kpis.actionableInsights > 1 ? "s" : ""
            } to review`
          : "No actions pending",

      icon: Bird,

      color: "emerald",
    },

    {
      id: "survival",

      question: "How well are the birds surviving?",

      label: "Survival",

      value: kpis.survival != null ? `${formatNumber(kpis.survival)}%` : "—",

      subValue:
        kpis.mortality != null
          ? `Mortality ${formatNumber(kpis.mortality)}%`
          : "No health data yet",

      icon: HeartPulse,

      color: "rose",
    },

    {
      id: "production",

      question: "How are the layer flocks producing?",

      label: isPortfolio ? "Layer Production" : "Egg Production",

      value: kpis.layRate != null ? `${formatNumber(kpis.layRate)}%` : "—",

      subValue:
        kpis.layRate != null
          ? "Layer production rate"
          : "No layer production data",

      icon: Egg,

      color: "amber",
    },

    {
      id: "feed",

      question: "How much feed are the birds consuming?",

      label: "Feed Intake",

      value:
        kpis.feedIntakePerBird != null
          ? `${formatNumber(kpis.feedIntakePerBird)}g`
          : "—",

      subValue:
        kpis.feedIntakePerBird != null
          ? "per bird · per day"
          : "No feed data yet",

      icon: Wheat,

      color: "sky",
    },

    {
      id: "performance",

      question: "Are the flocks performing against expectations?",

      label: "Flock Performance",

      value:
        kpis.performanceScore != null
          ? `${formatNumber(kpis.performanceScore)}%`
          : "—",

      badge: healthBadge,

      icon: Target,

      color: "violet",
    },
  ];
}

export function OperationalKpis({ kpis, isPortfolio }: OperationalKpisProps) {
  const items = buildKpis(kpis, isPortfolio);

  return (
    <section
      aria-label="Operational performance"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      {items.map((kpi) => (
        <KpiCard key={kpi.id} kpi={kpi} />
      ))}
    </section>
  );
}

const COLOR_TOKENS: Record<
  KpiColor,
  {
    iconBg: string;
    iconText: string;
    accentBar: string;
    glow: string;
  }
> = {
  amber: {
    iconBg: "bg-amber-500/10 dark:bg-amber-500/15",
    iconText: "text-amber-500",
    accentBar: "bg-amber-500",
    glow: "group-hover:shadow-amber-500/10",
  },

  rose: {
    iconBg: "bg-rose-500/10 dark:bg-rose-500/15",
    iconText: "text-rose-500",
    accentBar: "bg-rose-500",
    glow: "group-hover:shadow-rose-500/10",
  },

  sky: {
    iconBg: "bg-sky-500/10 dark:bg-sky-500/15",
    iconText: "text-sky-500",
    accentBar: "bg-sky-500",
    glow: "group-hover:shadow-sky-500/10",
  },

  violet: {
    iconBg: "bg-violet-500/10 dark:bg-violet-500/15",
    iconText: "text-violet-500",
    accentBar: "bg-violet-500",
    glow: "group-hover:shadow-violet-500/10",
  },

  emerald: {
    iconBg: "bg-emerald-500/10 dark:bg-emerald-500/15",
    iconText: "text-emerald-500",
    accentBar: "bg-emerald-500",
    glow: "group-hover:shadow-emerald-500/10",
  },
};

const BADGE_TONES = {
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",

  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

function KpiCard({ kpi }: { kpi: KpiDefinition }) {
  const Icon = kpi.icon;

  const colors = COLOR_TOKENS[kpi.color];

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-2xl",
        "border border-border/50 bg-card p-4",
        "transition-all duration-300",
        "hover:-translate-y-0.5",
        "hover:border-border hover:shadow-lg",
        colors.glow,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-0 top-0 h-full w-1",
          "opacity-70 transition-opacity",
          "duration-300 group-hover:opacity-100",
          colors.accentBar,
        )}
      />

      <div
        className={cn(
          "flex h-10 w-10 items-center",
          "justify-center rounded-xl",
          "transition-transform duration-300",
          "group-hover:scale-105",
          colors.iconBg,
        )}
      >
        <Icon className={cn("h-5 w-5", colors.iconText)} />
      </div>

      <p
        className="
          mt-4
          text-[11px]
          font-medium
          uppercase
          tracking-wider
          text-muted-foreground/70
        "
      >
        {kpi.label}
      </p>

      <p
        className="
          mt-1
          text-2xl
          font-bold
          tracking-tight
          text-foreground
        "
      >
        {kpi.value}
      </p>

      {kpi.subValue && (
        <p
          className="
            mt-0.5
            text-[11px]
            text-muted-foreground
          "
        >
          {kpi.subValue}
        </p>
      )}

      {kpi.badge && (
        <span
          className={cn(
            "mt-2 inline-flex items-center gap-1",
            "rounded-full px-2 py-0.5",
            "text-[10px] font-medium",
            BADGE_TONES[kpi.badge.tone],
          )}
        >
          <TriangleAlert className="h-2.5 w-2.5" />

          {kpi.badge.text}
        </span>
      )}

      <div
        className="
          pointer-events-none
          mt-2
          text-[10px]
          leading-snug
          text-muted-foreground/50
          opacity-0
          transition-opacity
          duration-300
          group-hover:opacity-100
        "
      >
        {kpi.question}
      </div>
    </article>
  );
}
