// app/dashboard/components/owner/kpis/deriveOwnerKpis.ts

export type InsightCategory = "growth" | "production" | "feed" | "health";

export type InsightSeverity = "info" | "low" | "medium" | "high" | "critical";

/**
 * Structured data behind an insight, when the backend sends it.
 *
 * NOTE: as of this fix, real API responses observed so far do NOT
 * include this field at all — despite insight.types.ts's Insight
 * interface declaring `data: InsightData` as required. Either the
 * backend isn't populating it yet, or a response serializer is
 * stripping it before it reaches the frontend. Marked optional here
 * until that's confirmed; every extractor below falls back to the
 * existing title-regex parsing when this is absent, so nothing breaks
 * either way — but the fix only fully "lands" once this is confirmed
 * present at runtime.
 */
export interface InsightData {
  actual?: number | string;
  expected?: number | string;
  expectedDisplay?: string;
  unit?: string;
}

export interface Insight {
  flockId: string;
  flockName: string;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
  isActionable: boolean;
  confidence: number;
  timestamp: string;
  data?: InsightData;
}

/**
 * Structured KPI values returned by the portfolio API.
 *
 * `farmsIncluded` / `farmsExcluded` are important because
 * not every farm necessarily has the data required for
 * a particular KPI.
 *
 * Example:
 *
 * layRate: {
 *   value: 91.4,
 *   farmsIncluded: 1,
 *   farmsExcluded: 1,
 * }
 */
export interface PortfolioKpiValue {
  value: number | null;
  farmsIncluded: number;
  farmsExcluded: number;
}

export interface PortfolioKpis {
  activeBirds: number;

  /**
   * Layer production only.
   * This should not be interpreted as production for
   * broilers or for all birds in a mixed portfolio.
   */
  layRate: PortfolioKpiValue;

  mortality: PortfolioKpiValue;

  survival: PortfolioKpiValue;

  /**
   * Actual feed consumption.
   * This is NOT FCR/feed efficiency.
   */
  feedIntakePerBird: PortfolioKpiValue;

  performanceScore: number | null;
}

export interface PortfolioPayload {
  overview: {
    farms: number;
    houses: number;
    activeFlocks: number;
    totalFlocks: number;
    activeBirds: number;
  };

  /**
   * NEW structured KPI section.
   *
   * NOTE: current real API responses do not include this field at
   * all (see the earlier bug it caused — every KPI relying solely on
   * this silently rendered null). Marked optional below via `?.`
   * access rather than assumed present. This is fix #1's job to
   * actually populate on the backend — untouched by this file's fix.
   */
  kpis?: PortfolioKpis;

  health: {
    status: string;
    criticalItems: number;
    highItems: number;
    mediumItems: number;
    actionableItems: number;
  };

  performance: {
    score: number | null;
    farmsEvaluated: number;
    farmsWithAttention: number;
    farmsCritical: number;
  };

  attention: Insight[];

  byFarm: Array<{
    farmId: string;
    farmName: string;

    houses?: {
      total: number;
      available: number;
      occupied: number;
      maintenance: number;
      decommissioned: number;
      resting: number;
    };

    flocks?: {
      total: number;
      active: number;
      suspended: number;
      closed: number;
    };

    birds: {
      current: number;
      active: number;
    };

    intelligence?: {
      health: string;
      insightCount: number;
      actionableInsightCount: number;
      criticalInsightCount: number;
      highInsightCount: number;
    };

    performanceScore: number | null;
  }>;
}

export interface FarmDetailPayload {
  farmId: string;
  farmName: string;

  houses: {
    total: number;
    occupied: number;
  };

  flocks: {
    total: number;
    active: number;
  };

  birds: {
    current: number;
    active: number;
  };

  intelligence: {
    health: string;
    insightCount: number;
    actionableInsightCount: number;
    criticalInsightCount: number;
    highInsightCount: number;
  };

  performanceScore: number | null;

  attention: Insight[];

  insights: Insight[];
}

export interface OwnerKpis {
  activeBirds: number;

  /**
   * Layer production percentage.
   */
  layRate: number | null;

  mortality: number | null;

  survival: number | null;

  /**
   * Actual feed consumption in grams per bird per day.
   */
  feedIntakePerBird: number | null;

  performanceScore: number | null;

  healthStatus: "healthy" | "watch" | "critical";

  actionableInsights: number;

  criticalInsights: number;
}

function deriveHealthStatus(
  criticalCount: number,
  rawHealth: string,
): "healthy" | "watch" | "critical" {
  if (criticalCount > 0) {
    return "critical";
  }

  if (rawHealth === "healthy") {
    return "healthy";
  }

  return "watch";
}

// ─────────────────────────────────────────────────────────────────────────
// EXTRACTORS
//
// Each prefers the structured `insight.data` field when present, and
// falls back to regex-parsing `insight.title` when it isn't — which,
// pending backend confirmation, may currently be every time. This
// keeps behavior identical to before when `data` is absent, and
// automatically improves the moment the backend actually populates it
// — no further frontend change needed at that point.
// ─────────────────────────────────────────────────────────────────────────

/**
 * Layer production rate.
 *
 * "Production Rate: 91.4%" → 91.4
 */
function extractPercentage(insight: Insight): number | null {
  if (insight.data?.actual != null) {
    const n = Number(insight.data.actual);
    if (Number.isFinite(n)) return n;
  }

  const match = insight.title.match(/([\d.]+)\s*%/);
  return match ? Number.parseFloat(match[1]) : null;
}

/**
 * "Feed Intake: 112.9g/bird/day" → 112.9
 */
function extractFeedIntake(insight: Insight): number | null {
  if (insight.data?.actual != null && insight.data?.unit?.includes("g")) {
    const n = Number(insight.data.actual);
    if (Number.isFinite(n)) return n;
  }

  const match = insight.title.match(/([\d.]+)\s*g\/bird\/day/i);
  return match ? Number.parseFloat(match[1]) : null;
}

/**
 * Mortality and survival both come from the SAME health insight
 * ("Mortality: 0.3% (Survival: 99.5%)"). `data.actual` can only hold
 * one number — if the backend's `data` ever turns out to carry only
 * mortality (the more likely primary metric), survival will still
 * need the regex fallback even after `data` is confirmed populated.
 * Not assuming one field solves both.
 */
function extractMortality(insight: Insight): number | null {
  if (insight.data?.actual != null && insight.category === "health") {
    const n = Number(insight.data.actual);
    if (Number.isFinite(n)) return n;
  }

  const match = insight.title.match(/Mortality:\s*([\d.]+)%/i);
  return match ? Number.parseFloat(match[1]) : null;
}

function extractSurvival(insight: Insight): number | null {
  // No dedicated data field for survival specifically observed —
  // always sourced from the title today. Revisit if/when the backend
  // starts sending survival as its own structured value.
  const match = insight.title.match(/Survival:\s*([\d.]+)%/i);
  return match ? Number.parseFloat(match[1]) : null;
}

/**
 * Derive KPIs from a selected farm.
 *
 * NOTE:
 * Farm detail currently exposes insights[] rather than
 * a structured KPI object, so this keeps the existing
 * farm-level compatibility.
 *
 * Long-term, farm detail should also expose structured
 * kpis just like the portfolio endpoint.
 */
function deriveFarmKpis(farmDetail: FarmDetailPayload): OwnerKpis {
  const production = farmDetail.insights.find(
    (insight) => insight.category === "production",
  );

  const feed = farmDetail.insights.find(
    (insight) => insight.category === "feed",
  );

  const health = farmDetail.insights.find(
    (insight) => insight.category === "health",
  );

  const layRate = production ? extractPercentage(production) : null;

  const feedIntakePerBird = feed ? extractFeedIntake(feed) : null;

  const mortality = health ? extractMortality(health) : null;

  const survival = health ? extractSurvival(health) : null;

  return {
    activeBirds: farmDetail.birds.active,

    layRate,

    mortality,

    survival,

    feedIntakePerBird,

    performanceScore: farmDetail.performanceScore,

    healthStatus: deriveHealthStatus(
      farmDetail.intelligence.criticalInsightCount,
      farmDetail.intelligence.health,
    ),

    actionableInsights: farmDetail.intelligence.actionableInsightCount,

    criticalInsights: farmDetail.intelligence.criticalInsightCount,
  };
}

/**
 * Main KPI selector.
 */
export function deriveOwnerKpis(
  portfolio: PortfolioPayload | undefined,
  farmDetail: FarmDetailPayload | undefined,
  isPortfolio: boolean,
): OwnerKpis | null {
  /**
   * ALL FARMS
   *
   * Use the structured portfolio.kpis object.
   *
   * NEVER derive KPIs from portfolio.attention.
   *
   * NOTE: portfolio.kpis is currently not sent by the backend at all
   * (see file-level NOTE above) — every field below resolves to null
   * until that's built. This is fix #1's scope, not touched here.
   */
  if (isPortfolio) {
    if (!portfolio) {
      return null;
    }

    const portfolioKpis = portfolio.kpis;

    return {
      activeBirds: portfolioKpis?.activeBirds ?? portfolio.overview.activeBirds,

      layRate: portfolioKpis?.layRate?.value ?? null,

      mortality: portfolioKpis?.mortality?.value ?? null,

      survival: portfolioKpis?.survival?.value ?? null,

      feedIntakePerBird: portfolioKpis?.feedIntakePerBird?.value ?? null,

      performanceScore:
        portfolioKpis?.performanceScore ?? portfolio.performance.score ?? null,

      healthStatus: deriveHealthStatus(
        portfolio.health.criticalItems,
        portfolio.health.status,
      ),

      actionableInsights: portfolio.health.actionableItems,

      criticalInsights: portfolio.health.criticalItems,
    };
  }

  /**
   * SELECTED FARM
   */
  if (!farmDetail) {
    return null;
  }

  return deriveFarmKpis(farmDetail);
}
