// app/dashboard/farms/[farmId]/components/helpers.ts

import type { FarmState } from "./FarmStatusHero";

/* ── Numbers ───────────────────────────────────────────────── */

export function formatBirds(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 1 : 1)}K`;
  return n.toString();
}

export function formatNumber(n: number): string {
  return n.toLocaleString();
}

export function formatCurrency(n: number): string {
  return `$${n.toLocaleString()}`;
}

export function formatPercent(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}

/* ── Dates ─────────────────────────────────────────────────── */

export function formatRelative(iso: string): string {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function formatDateRange(start: Date, end: Date): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`;
}

/* ── Tone ──────────────────────────────────────────────────── */

export type Tone = "success" | "warning" | "danger" | "neutral";

export const TONE_TEXT: Record<Tone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-foreground-muted",
};

export const TONE_BG: Record<Tone, string> = {
  success: "bg-success-bg/50",
  warning: "bg-warning-bg/50",
  danger: "bg-danger-bg/50",
  neutral: "bg-background-subtle",
};

export const TONE_DOT: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-foreground-subtle",
};

export function deltaTone(delta: number, invert = false): Tone {
  if (delta === 0) return "neutral";
  const positive = delta > 0;
  const good = invert ? !positive : positive;
  return good ? "success" : "danger";
}