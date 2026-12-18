// lib/dashboard/metrics.ts
//
// What a change MEANS for each metric. A bigger number is not always better:
// more mortality is bad, more eggs are good, more feed is neither. Colour and
// icon follow meaning, never direction, and this is the ONLY place that
// decides it.

import { formatSignedInt, formatSignedPct } from "./format";

export type Polarity = "up-good" | "down-good" | "neutral";

export type MetricKey =
  | "eggs"
  | "mortality"
  | "revenue"
  | "profit"
  | "henDay"
  | "feed"
  | "birds"
  | "coverage";

interface MetricSpec {
  polarity: Polarity;
  unit: string;
  /**
   * Below this previous value a percentage is noise ("1 → 2 deaths" is +100%).
   * The change is then shown as an absolute number and never coloured as bad.
   */
  minBaseline: number;
}

export const METRICS: Record<MetricKey, MetricSpec> = {
  eggs: { polarity: "up-good", unit: "eggs", minBaseline: 0 },
  mortality: { polarity: "down-good", unit: "birds", minBaseline: 10 },
  revenue: { polarity: "up-good", unit: "KES", minBaseline: 0 },
  profit: { polarity: "up-good", unit: "KES", minBaseline: 0 },
  henDay: { polarity: "up-good", unit: "%", minBaseline: 0 },
  // More or less feed is neither good nor bad on its own; it depends on the flock.
  feed: { polarity: "neutral", unit: "kg", minBaseline: 0 },
  birds: { polarity: "neutral", unit: "birds", minBaseline: 0 },
  coverage: { polarity: "up-good", unit: "flocks", minBaseline: 0 },
};

/**
 * A money change is shown only when the backend says which window it was
 * measured against (`previous.period`). Without that, "-51%" could be month to
 * date against a full month, so it stays hidden.
 */
export function showMoneyDelta(money: {
  change: unknown;
  previous: { period?: unknown } | null;
}): boolean {
  return Boolean(money.change && money.previous?.period);
}

/**
 * A comparison built on a handful of logged days is noise. Below this share of
 * logged days the change is not shown as a number at all.
 */
export const MIN_COVERAGE_FOR_COMPARISON = 0.5;

export interface Coverage {
  logged: number;
  total: number;
}

export function hasEnoughCoverage(coverage?: Coverage): boolean {
  // Single-day periods ("Today") cannot be partially covered.
  if (!coverage || coverage.total <= 1) return true;
  return coverage.logged / coverage.total >= MIN_COVERAGE_FOR_COMPARISON;
}

export type ComparisonTone = "good" | "bad" | "neutral";

export interface Comparison {
  direction: "up" | "down" | "flat" | "none";
  tone: ComparisonTone;
  /** "+6.4%", "+2 birds", "No change", "No comparison". */
  text: string;
  /** What it is compared against, e.g. "vs previous 7 days". */
  basis: string;
}

const NONE: Comparison = {
  direction: "none",
  tone: "neutral",
  text: "No comparison",
  basis: "",
};

function toneFor(polarity: Polarity, direction: "up" | "down"): ComparisonTone {
  if (polarity === "neutral") return "neutral";
  const improved =
    polarity === "up-good" ? direction === "up" : direction === "down";
  return improved ? "good" : "bad";
}

/**
 * @param pct  the backend's change. It is like-for-like where the backend says
 *             so, which is why it is never recomputed here from the totals.
 * @param current/previous  raw totals, used only for the small-baseline rule.
 */
export function compare(
  metric: MetricKey,
  input: {
    pct: number | null;
    current?: number;
    previous?: number;
    basis: string;
    /** Days with a record vs days in the period. Mutes the change when low. */
    coverage?: Coverage;
  },
): Comparison {
  const spec = METRICS[metric];
  const { pct, current, previous, basis, coverage } = input;

  if (!hasEnoughCoverage(coverage)) {
    return {
      direction: "none",
      tone: "neutral",
      text: "Too few days to compare",
      basis: coverage ? `${coverage.logged} of ${coverage.total} days logged` : basis,
    };
  }

  if (pct === null) return { ...NONE };

  if (
    spec.minBaseline > 0 &&
    current !== undefined &&
    previous !== undefined &&
    previous < spec.minBaseline
  ) {
    const delta = current - previous;
    if (delta === 0) {
      return { direction: "flat", tone: "neutral", text: "No change", basis };
    }
    return {
      direction: delta > 0 ? "up" : "down",
      tone: "neutral",
      text: `${formatSignedInt(delta)} ${Math.abs(delta) === 1 ? spec.unit.replace(/s$/, "") : spec.unit}`,
      basis,
    };
  }

  if (Math.abs(pct) < 0.05) {
    return { direction: "flat", tone: "neutral", text: "No change", basis };
  }

  const direction = pct > 0 ? "up" : "down";
  return {
    direction,
    tone: toneFor(spec.polarity, direction),
    text: formatSignedPct(pct),
    basis,
  };
}