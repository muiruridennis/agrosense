// app/dashboard/insights/components/insight-ui.ts
//
// Shared vocabulary for the Insights surface. Every severity color,
// label, and rank lives here. Every other file reads from here.

import type {
  InsightCategoryValue,
  InsightSeverityValue,
  InsightDto,
  ScopedInsight,
} from "@/types/insight";

export type InsightActionKind = "acknowledge" | "dismiss" | "resolve";

export const SEVERITY_ORDER: InsightSeverityValue[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
];

export const SEVERITY: Record<
  InsightSeverityValue,
  {
    label: string;
    /** Left-edge accent for rows. */
    edge: string;
    /** Solid dot for rows and chips. */
    dot: string;
    /** Severity word color. */
    text: string;
    /** Soft pill background + matching text color. */
    pill: string;
    /** 5 = worst. Used only to sort; never surfaced as a score. */
    rank: number;
  }
> = {
  critical: {
    label: "Critical",
    edge: "border-l-danger",
    dot: "bg-danger",
    text: "text-danger",
    pill: "bg-danger-bg text-danger",
    rank: 5,
  },
  high: {
    label: "High",
    edge: "border-l-warning",
    dot: "bg-warning",
    text: "text-warning",
    pill: "bg-warning-bg text-warning",
    rank: 4,
  },
  medium: {
    label: "Medium",
    edge: "border-l-accent",
    dot: "bg-accent",
    text: "text-accent-dark",
    pill: "bg-accent-light text-accent-dark",
    rank: 3,
  },
  low: {
    label: "Low",
    edge: "border-l-info",
    dot: "bg-info",
    text: "text-info",
    pill: "bg-info-bg text-info",
    rank: 2,
  },
  info: {
    label: "Info",
    edge: "border-l-border",
    dot: "bg-foreground-subtle",
    text: "text-foreground-muted",
    pill: "bg-muted text-foreground-muted",
    rank: 1,
  },
};

/**
 * Findings are ordered by:
 *   1. Severity rank (critical first).
 *   2. dataThrough desc (freshest data first — a critical finding on
 *      stale data is less actionable than one on today's records).
 *   3. evaluatedAt desc (tiebreak on when the rule last ran).
 *   4. title (stable, deterministic).
 *
 * We do NOT invent a "priority score". The backend does not provide
 * one, and fabricating one would misrepresent the data.
 */
export function compareInsights(
  a: Pick<InsightDto, "severity" | "dataThrough" | "evaluatedAt" | "title">,
  b: Pick<InsightDto, "severity" | "dataThrough" | "evaluatedAt" | "title">,
): number {
  const sev = SEVERITY[b.severity].rank - SEVERITY[a.severity].rank;
  if (sev !== 0) return sev;

  const at = a.dataThrough ?? "";
  const bt = b.dataThrough ?? "";
  if (at !== bt) return bt.localeCompare(at);

  if (a.evaluatedAt !== b.evaluatedAt) {
    return b.evaluatedAt.localeCompare(a.evaluatedAt);
  }
  return a.title.localeCompare(b.title);
}

const CATEGORY_LABEL: Record<InsightCategoryValue, string> = {
  health: "Health",
  production: "Production",
  feed: "Feed",
  growth: "Growth",
  environment: "Environment",
  financial: "Financial",
  water: "Water",
  mortality: "Mortality",
  uniformity: "Uniformity",
};

export function categoryLabel(c: string): string {
  return (
    CATEGORY_LABEL[c as InsightCategoryValue] ??
    c.charAt(0).toUpperCase() + c.slice(1)
  );
}

export function flockLabel(insight: {
  flock: { id: string; name: string | null };
}): string {
  return insight.flock.name ?? `Flock ${insight.flock.id.slice(0, 6)}`;
}

export function houseLabel(houseId: string | null): string | null {
  if (!houseId) return null;
  return `House ${houseId.slice(0, 6)}`;
}

/** "2026-10-04" → "4 Oct". Read as UTC so the day never shifts. */
export function formatDataDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** "2026-10-04" → "today" / "yesterday" / "3 days ago" / "4 Oct". */
export function relativeDataDate(isoDate: string, now = new Date()): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const days = Math.round((todayUtc - d.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days <= 6) return `${days} days ago`;
  return formatDataDate(isoDate);
}

export function formatActionDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function humanMetric(metric: string | null): string | null {
  if (!metric) return null;
  const words = metric.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Signed fraction → "−6.7%". */
export function formatChange(fraction: number): string {
  const pct = Math.abs(fraction * 100).toFixed(1);
  const sign = fraction < 0 ? "−" : fraction > 0 ? "+" : "";
  return `${sign}${pct}%`;
}

export const CONFIDENCE_LABEL = {
  strong: "High confidence",
  moderate: "Moderate confidence",
  weak: "Low confidence",
} as const;

export function evidenceCopy(
  basis: string | null | undefined,
): string | null {
  switch (basis) {
    case "flock-history":
      return "Compared with this flock's own recent records.";
    case "benchmark":
      return "Compared with typical values for this breed and age, not with this flock's own history.";
    case "mixed":
      return "One measure is compared with the flock's own history and the other with typical values.";
    case "records":
      return "Based on the records themselves, not a measurement of the birds.";
    default:
      return null;
  }
}

/**
 * Freshness thresholds. We consider data "current" if it's from today
 * or yesterday — farms on a daily logging cadence will always fall in
 * this window. Anything older is surfaced as a caveat, never hidden.
 */
export const FRESHNESS = {
  currentDays: 1,
  staleDays: 2,
} as const;

export function dataAgeDays(
  dataThrough: string | null,
  now = new Date(),
): number | null {
  if (!dataThrough) return null;
  const d = new Date(`${dataThrough}T00:00:00Z`);
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Math.round((todayUtc - d.getTime()) / 86_400_000);
}

/** A finding is "contextual" when its concern is not the flock itself. */
export function isDataQuality(insight: ScopedInsight): boolean {
  return insight.concern === "data-quality";
}

/** localStorage key for the first-run intro. */
export const INTRO_DISMISSED_KEY = "agrosense.insights.intro.v1";