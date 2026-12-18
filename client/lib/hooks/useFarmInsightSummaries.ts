// lib/hooks/useFarmInsightSummaries.ts
"use client";

import { useMemo } from "react";
import { useFarmInsights } from "@/lib/hooks/scoped/useFarmInsights";
import type { InsightSeverityValue } from "@/types/insight";

/** The picker is a landing page, not a work surface. Cap the fan-out. */
export const FARM_SUMMARY_CAP = 4;

export interface FarmInsightSummary {
  farmId: string;
  /** Operational flocks, matching useFarmInsights' own filter. */
  flockCount: number;
  /** Flocks actually evaluated (bounded by the per-farm cap). */
  evaluatedFlocks: number;
  /** Active insights across the evaluated flocks. */
  active: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  dataGaps: number;
  /** Highest severity present, for the card stripe. */
  topSeverity: InsightSeverityValue | null;
  isLoading: boolean;
}

export interface FarmInsightSummariesResult {
  byFarmId: Record<string, FarmInsightSummary>;
  /** True when the farm count exceeds FARM_SUMMARY_CAP. */
  isTruncated: boolean;
}

/**
 * One summary per farm, for the all-farms picker.
 *
 * Bounded fan-out: only the first FARM_SUMMARY_CAP farms get
 * evaluated. Farms beyond the cap fall back to a plain card in the
 * picker — no stripes, no counts.
 */
export function useFarmInsightSummaries(
  farmIds: string[],
): FarmInsightSummariesResult {
  const capped = useMemo(
    () => farmIds.slice(0, FARM_SUMMARY_CAP),
    [farmIds],
  );
  const isTruncated = farmIds.length > FARM_SUMMARY_CAP;

  // One summary hook per capped farm. Hooks cannot be called in a loop
  // dynamically, so we call a fixed number and map the results.
  const s0 = useFarmInsights(capped[0] ?? null);
  const s1 = useFarmInsights(capped[1] ?? null);
  const s2 = useFarmInsights(capped[2] ?? null);
  const s3 = useFarmInsights(capped[3] ?? null);
  const results = [s0, s1, s2, s3];

  const byFarmId: Record<string, FarmInsightSummary> = {};
  for (let i = 0; i < capped.length; i++) {
    const farmId = capped[i];
    const r = results[i];
    const activeInsights = r.insights.filter((x) => x.status === "active");

    const critical = activeInsights.filter((x) => x.severity === "critical").length;
    const high = activeInsights.filter((x) => x.severity === "high").length;
    const medium = activeInsights.filter((x) => x.severity === "medium").length;
    const low = activeInsights.filter((x) => x.severity === "low").length;
    const dataGaps = activeInsights.filter((x) => x.concern === "data-quality").length;

    let topSeverity: InsightSeverityValue | null = null;
    if (critical > 0) topSeverity = "critical";
    else if (high > 0) topSeverity = "high";
    else if (medium > 0) topSeverity = "medium";
    else if (low > 0) topSeverity = "low";

    byFarmId[farmId] = {
      farmId,
      flockCount: r.totalFlocks,
      evaluatedFlocks: r.evaluatedFlockIds.length,
      active: activeInsights.length,
      critical,
      high,
      medium,
      low,
      dataGaps,
      topSeverity,
      isLoading: r.isLoading,
    };
  }

  return { byFarmId, isTruncated };
}