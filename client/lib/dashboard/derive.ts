// lib/dashboard/derive.ts
//
// Distribution view model (birds by farm or flock). The key-figures band lives
// in hero.ts and the period charts in analytics.ts.
//
// A value the API did not provide is never turned into zero.

import type { FlockBreakdownRow, PortfolioResponse } from "@/types/portfolio";

import { formatDay } from "./dates";
import { plural } from "./format";

// ─────────────────────────────────────────────────────────────────────────
// Distribution
// ─────────────────────────────────────────────────────────────────────────

export interface DistributionSegment {
  id: string;
  label: string;
  value: number;
  share: number;
  sub?: string;
  /** Index into the chart colour tokens (0–4). */
  colorIndex: number;
}

export interface DistributionModel {
  question: string;
  total: number;
  segments: DistributionSegment[];
}

const MAX_SEGMENTS = 5;

const titleCase = (text: string): string =>
  text.length === 0 ? text : text[0].toUpperCase() + text.slice(1);

/** A flock with no name still needs something to be called. */
export function flockLabel(
  row: Pick<FlockBreakdownRow, "flockName" | "flockType" | "placementDate">,
): string {
  return (
    row.flockName ??
    `${titleCase(row.flockType)} · placed ${formatDay(row.placementDate)}`
  );
}

export function buildDistribution(
  data: PortfolioResponse,
  flocks: FlockBreakdownRow[] | null,
): DistributionModel | null {
  const source: Array<{ id: string; label: string; value: number; sub?: string }> =
    data.scope.kind === "portfolio"
      ? data.farms.map((farm) => ({
          id: farm.farmId,
          label: farm.name,
          value: farm.liveBirds,
          sub: plural(farm.openFlocks, "flock"),
        }))
      : (flocks ?? []).map((flock) => ({
          id: flock.flockId,
          label: flockLabel(flock),
          value: flock.currentCount,
          sub: titleCase(flock.flockType),
        }));

  if (data.scope.kind === "farm" && flocks === null) return null;

  const positive = source
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = positive.reduce((sum, entry) => sum + entry.value, 0);
  if (total === 0) return null;

  const head = positive.slice(0, MAX_SEGMENTS - (positive.length > MAX_SEGMENTS ? 1 : 0));
  const tail = positive.slice(head.length);

  const segments: DistributionSegment[] = head.map((entry, index) => ({
    ...entry,
    share: entry.value / total,
    colorIndex: index,
  }));

  if (tail.length > 0) {
    const value = tail.reduce((sum, entry) => sum + entry.value, 0);
    segments.push({
      id: "other",
      label: `${tail.length} others`,
      value,
      share: value / total,
      colorIndex: MAX_SEGMENTS - 1,
    });
  }

  return {
    question:
      data.scope.kind === "portfolio"
        ? "Where are my birds?"
        : "How are my birds split across flocks?",
    total,
    segments,
  };
}