// app/dashboard/farms/components/FarmCard.tsx
"use client";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { getFarmStateDescription } from "./getFarmState";
import type { FarmState } from "./getFarmState";

interface Props {
  data: {
    farm: any;
    birdsActive: number;
    houseTotal: number;
    houseOccupied: number;
    flockActive: number;
    performanceScore: number | null;
    actionable: number;
    criticalInsights: number;
    insightCount: number;
    attentionSummary: string | null;
    lastUpdatedAt: string | null;
  };
  state: FarmState;
  isCurrentScope: boolean;
  index?: number;
}

/* ─────────────────────────────────────────────────────────────
   STATE PRESENTATION
   One map, one source of truth for how each state looks.
   The description text comes from getFarmState — no duplication.
   ───────────────────────────────────────────────────────────── */

const STATE_STYLE: Record<
  FarmState,
  { dot: string; chip: string; text: string; label: string }
> = {
  "not-evaluated": {
    dot: "bg-foreground-subtle",
    chip: "bg-background-subtle border-border",
    text: "text-foreground-muted",
    label: "Not evaluated",
  },
  healthy: {
    dot: "bg-success",
    chip: "bg-success-bg/60 border-success/25",
    text: "text-success",
    label: "Healthy",
  },
  attention: {
    dot: "bg-warning",
    chip: "bg-warning-bg/60 border-warning/25",
    text: "text-warning",
    label: "Attention",
  },
  critical: {
    dot: "bg-danger",
    chip: "bg-danger-bg/60 border-danger/30",
    text: "text-danger",
    label: "Critical",
  },
};

export function FarmCard({
  data,
  state,
  isCurrentScope,
  index = 0,
}: Props) {
  const {
    farm,
    birdsActive,
    houseTotal,
    houseOccupied,
    performanceScore,
    actionable,
    criticalInsights,
    insightCount,
    attentionSummary,
    lastUpdatedAt,
  } = data;

  const t = STATE_STYLE[state];
  const description = getFarmStateDescription(state);
  const location = farm.location ?? farm.region ?? null;

  // Contextual primary CTA — a critical farm links to insights,
  // a healthy farm links to the farm detail. Same destination
  // pattern, different intent.
  const isCritical = state === "critical";
  const isAttention = state === "attention";
  const ctaHref = isCritical
    ? `/dashboard/farms/${farm.id}/insights`
    : `/dashboard/farms/${farm.id}`;
  const ctaLabel = isCritical
    ? "Review issues"
    : isAttention
      ? "Review"
      : "Open";

  // Reason line: prefer the actionable summary when present,
  // otherwise fall back to the state description. Never both.
  const reasonText = attentionSummary ?? description;

  return (
    <Link
      href={`/dashboard/farms/${farm.id}`}
      style={{ animationDelay: `${index * 40}ms` }}
      className={cn(
        "group animate-fade-up relative flex flex-col overflow-hidden rounded-xl",
        "border border-border bg-card",
        "opacity-0",
        "transition-all duration-200 ease-out",
        "hover:border-input hover:shadow-[0_8px_24px_-16px_rgba(9,9,11,0.14)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        isCurrentScope && "ring-2 ring-primary/20",
      )}
    >
      {/* ── State badge row ─────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]",
            t.chip,
            t.text,
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
          {t.label}
        </span>

        {isCurrentScope && (
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
            Viewing
          </span>
        )}
      </div>

      {/* ── Identity ────────────────────────────────────────── */}
      <div className="px-5 pt-4">
        <h3 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.015em] text-foreground transition-colors group-hover:text-primary">
          {farm.name}
        </h3>
        {location && (
          <p className="mt-1 flex items-center gap-1 truncate text-[11.5px] text-foreground-subtle">
            <MapPin className="h-3 w-3 shrink-0" />
            {location}
          </p>
        )}
      </div>

      {/* ── Reason line ─────────────────────────────────────── */}
      <div className="px-5 pt-3">
        <p className="line-clamp-2 text-[12.5px] leading-relaxed text-foreground-muted">
          {reasonText}
        </p>
      </div>

      {/* ── Metrics ─────────────────────────────────────────── */}
      <div className="mt-5 grid grid-cols-3 gap-4 border-t border-border px-5 py-4">
        <Metric
          value={birdsActive.toLocaleString()}
          label="Birds"
        />
        <Metric
          value={`${houseOccupied}/${houseTotal}`}
          label="Houses"
        />
        <Metric
          value={performanceScore != null ? `${performanceScore}%` : "—"}
          label="Performance"
          tone={
            performanceScore == null
              ? "default"
              : performanceScore >= 90
                ? "success"
                : performanceScore >= 75
                  ? "warning"
                  : "danger"
          }
        />
      </div>

      {/* ── Footer: context + CTA ───────────────────────────── */}
      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
        <span className="truncate text-[10.5px] text-foreground-subtle">
          {criticalInsights > 0
            ? `${criticalInsights} critical issue${criticalInsights === 1 ? "" : "s"}`
            : actionable > 0
              ? `${actionable} item${actionable === 1 ? "" : "s"} need review`
              : insightCount > 0
                ? `${insightCount} insight${insightCount === 1 ? "" : "s"} reviewed`
                : lastUpdatedAt
                  ? `Updated ${formatRelative(lastUpdatedAt)}`
                  : "No records yet"}
        </span>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
            isCritical
              ? "text-danger group-hover:bg-danger/10"
              : "text-primary group-hover:bg-primary/10",
          )}
        >
          {ctaLabel}
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

/* ── Metric ───────────────────────────────────────────────── */

function Metric({
  value,
  label,
  tone = "default",
}: {
  value: string;
  label: string;
  tone?: "default" | "success" | "warning" | "danger";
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
    <div className="min-w-0">
      <p
        className={cn(
          "truncate text-[14px] font-bold tabular-nums tracking-[-0.015em]",
          valueColor,
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
        {label}
      </p>
    </div>
  );
}

/* ── Relative time ────────────────────────────────────────── */

function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}