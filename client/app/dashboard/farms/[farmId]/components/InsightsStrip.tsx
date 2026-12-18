// app/dashboard/farms/[farmId]/components/InsightsStrip.tsx
"use client";

import Link from "next/link";
import { ArrowRight, TrendingUp, Droplet, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Insight {
  id: string;
  icon: React.ElementType;
  iconBg: string;
  iconText: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}

interface Props {
  farmId: string;
  insights: Omit<Insight, "icon" | "iconBg" | "iconText">[] &
    { tone: "success" | "warning" | "danger" }[];
}

const TONE_MAP = {
  success: {
    icon: TrendingUp,
    iconBg: "bg-success-bg/70",
    iconText: "text-success",
  },
  warning: {
    icon: Droplet,
    iconBg: "bg-warning-bg/70",
    iconText: "text-warning",
  },
  danger: {
    icon: AlertTriangle,
    iconBg: "bg-danger-bg/70",
    iconText: "text-danger",
  },
} as const;

export function InsightsStrip({ farmId, insights }: Props) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/15 text-accent">
          <span className="text-[12px]">✦</span>
        </span>
        <h3 className="text-[12.5px] font-bold tracking-[-0.01em] text-foreground">
          Farm Insights &amp; Recommendations
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {insights.map((i) => {
          const tone = TONE_MAP[i.tone];
          const Icon = tone.icon;
          return (
            <div
              key={i.id}
              className="flex flex-col rounded-xl border border-border bg-background/50 p-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                    tone.iconBg,
                    tone.iconText,
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-foreground">
                    {i.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-foreground-muted">
                    {i.description}
                  </p>
                </div>
              </div>

              <Link
                href={i.ctaHref}
                className="mt-3 inline-flex items-center gap-1 self-start text-[11px] font-semibold text-primary transition-colors hover:text-accent"
              >
                {i.ctaLabel}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}