// app/dashboard/farms/[farmId]/components/FarmStatusHero.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Bird,
  Building2,
  HeartPulse,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { HeroContent, HeroCta } from "./computeHeroContent";
import { formatBirds, formatPercent } from "./helpers";

export type FarmState =
  | "setup"
  | "starting"
  | "healthy"
  | "attention"
  | "critical";

const CHIP_STYLE: Record<
  FarmState,
  { bg: string; text: string; dot: string; ring: string }
> = {
  setup: {
    bg: "bg-slate-950/60",
    text: "text-slate-100",
    dot: "bg-slate-300",
    ring: "ring-white/25",
  },
  starting: {
    bg: "bg-blue-950/60",
    text: "text-blue-100",
    dot: "bg-blue-400",
    ring: "ring-blue-300/40",
  },
  healthy: {
    bg: "bg-emerald-950/60",
    text: "text-emerald-100",
    dot: "bg-emerald-400",
    ring: "ring-emerald-300/40",
  },
  attention: {
    bg: "bg-amber-950/60",
    text: "text-amber-100",
    dot: "bg-amber-400",
    ring: "ring-amber-300/40",
  },
  critical: {
    bg: "bg-red-950/65",
    text: "text-red-100",
    dot: "bg-red-500",
    ring: "ring-red-400/45",
  },
};

interface HeroKpis {
  birds: number;
  houses: number;
  productionRate: number;
  mortalityRate: number;
}

interface Props {
  content: HeroContent;
  kpis: HeroKpis;
  imageUrl?: string | null;
  /** Prefix for relative hrefs (e.g. "/dashboard/farms/abc"). */
  hrefBase: string;
  /** Callback for CTA actions that aren't plain navigation. */
  onAction: (cta: HeroCta) => void;
}

export function FarmStatusHero({
  content,
  kpis,
  imageUrl,
  hrefBase,
  onAction,
}: Props) {
  const chip = CHIP_STYLE[content.statusChip.tone];

  const resolveHref = (href: string) =>
    href.startsWith("/") ? `${hrefBase}${href}` : href;

  return (
    <section className="relative overflow-hidden rounded-2xl bg-hero-deep">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 900px"
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(70% 90% at 90% 10%, #1E3A8A 0%, #0F172A 45%, transparent 70%),
              linear-gradient(135deg, #1A2333 0%, #0F1729 50%, #0B1120 100%)
            `,
          }}
        />
      )}

      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/60 to-transparent"
      />

      <div className="relative flex min-h-[200px] flex-col justify-between gap-6 p-6">
        <div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] ring-1 backdrop-blur-md",
              chip.bg,
              chip.ring,
              chip.text,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", chip.dot)} />
            {content.statusChip.label}
          </span>

          <h2 className="mt-4 text-[26px] font-bold leading-tight tracking-[-0.025em] text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.5)] sm:text-[30px]">
            {content.headline}
          </h2>
          <p className="mt-1.5 max-w-xl text-[13px] font-medium text-white/85">
            {content.subline}
          </p>

          {(content.primaryCta || content.secondaryLink) && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {content.primaryCta && (
                <button
                  type="button"
                  onClick={() => onAction(content.primaryCta!)}
                  className={cn(
                    "group inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2",
                    "text-[12.5px] font-semibold text-slate-900",
                    "shadow-lg shadow-black/20 transition-colors hover:bg-white/90",
                  )}
                >
                  {content.primaryCta.label}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
              {content.secondaryLink && (
                <Link
                  href={resolveHref(content.secondaryLink.href)}
                  className="text-[12px] font-medium text-white/70 underline-offset-4 hover:text-white hover:underline"
                >
                  {content.secondaryLink.label}
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <HeroKpi
            icon={Bird}
            value={formatBirds(kpis.birds)}
            label="Total Birds"
          />
          <HeroKpi
            icon={Building2}
            value={String(kpis.houses)}
            label="Active Houses"
          />
          <HeroKpi
            icon={TrendingUp}
            value={formatPercent(kpis.productionRate)}
            label="Production Rate"
            tone="emerald"
          />
          <HeroKpi
            icon={HeartPulse}
            value={formatPercent(kpis.mortalityRate)}
            label="Mortality Rate"
            tone="amber"
          />
        </div>
      </div>
    </section>
  );
}

function HeroKpi({
  icon: Icon,
  value,
  label,
  tone = "default",
}: {
  icon: React.ElementType;
  value: string;
  label: string;
  tone?: "default" | "emerald" | "amber";
}) {
  const valueColor =
    tone === "emerald"
      ? "text-emerald-300"
      : tone === "amber"
        ? "text-amber-300"
        : "text-white";

  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-md">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.08] ring-1 ring-white/15">
        <Icon className="h-4 w-4 text-white/75" strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "text-[15px] font-bold leading-none tabular-nums tracking-[-0.02em]",
            valueColor,
          )}
        >
          {value}
        </p>
        <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/65">
          {label}
        </p>
      </div>
    </div>
  );
}
