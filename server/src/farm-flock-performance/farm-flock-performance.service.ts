// farm-flock-performance/farm-flock-performance.service.ts

import { Injectable, Logger } from '@nestjs/common';

import { FlockService } from '../flock/flock.service';
import { FlockStatus } from '../flock/enums';

import { InsightService } from '../insight/insight.service';
import {
  Insight,
  InsightCategory,
  InsightKind,
  InsightSeverity,
  InsightStatus,
  SEVERITY_RANK,
  FlockEvaluation,
} from '../insight/insight.types';
import {
  InsightReading,
  readInsight,
} from '../insight/insight-reading.adapter';

export interface FlockPerformance {
  flockId: string;
  flockName: string | null;

  status: FlockStatus;
  currentBirds: number;

  /** False when the insight engine has fewer than 3 logged records. */
  assessable: boolean;

  /** Number of flock records considered logged by the insight summary. */
  recordsLogged: number;

  /**
   * Operational performance score.
   *
   * This is intentionally a command-center score derived from
   * active insights. It is NOT a scientific poultry index.
   */
  performanceScore: number;

  health: {
    status: 'healthy' | 'attention' | 'critical';
    mortalityRisk: 'normal' | 'elevated' | 'critical';
  };

  insights: {
    total: number;
    actionable: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };

  categories: {
    production: CategoryPerformance;
    feed: CategoryPerformance;
    health: CategoryPerformance;
    growth: CategoryPerformance;
  };

  /**
   * Actionable concerns only, ranked by severity. This is the
   * "what needs action" (Level 3) feed — PortfolioService builds
   * its `attention` array from this.
   *
   * There is intentionally no cap here. Bounding the list for
   * display is a presentation decision and belongs to the caller.
   */
  topConcerns: PerformanceConcern[];

  /**
   * Every active insight for this flock, actionable or not. This is
   * the "what does the data say" (Level 2) feed.
   *
   * Informational insights are retained so consumers can access
   * the complete evaluated insight set.
   */
  allConcerns: PerformanceConcern[];

  evaluatedAt: Date;
}

export interface FarmFlockPerformance {
  farmId: string;

  flocks: {
    total: number;
    active: number;
    suspended: number;
    closed: number;
  };

  birds: {
    /**
     * Operational birds = active + suspended.
     * Closed flocks are excluded.
     */
    total: number;

    /**
     * Birds belonging to ACTIVE flocks.
     */
    active: number;

    /**
     * Birds belonging to flocks whose health is not healthy.
     */
    atRisk: number;
  };

  performance: {
    score: number | null;

    evaluatedFlocks: number;
    healthyFlocks: number;
    attentionFlocks: number;
    criticalFlocks: number;
  };

  insights: {
    total: number;
    actionable: number;
    critical: number;
    high: number;
  };

  flocksPerformance: FlockPerformance[];

  evaluatedAt: Date;
}

export interface CategoryPerformance {
  status: 'healthy' | 'attention' | 'critical' | 'no_data';

  insightCount: number;

  actionable: boolean;

  highestSeverity: InsightSeverity | null;
}

export interface PerformanceConcern {
  kind: InsightKind;

  category: string;

  severity: InsightSeverity;

  title: string;

  description: string;

  isActionable: boolean;

  /**
   * v2 replacement for the old numeric `confidence`. A tier, not a
   * percentage — see Insight.evidenceStrength.
   */
  evidenceStrength: 'strong' | 'moderate' | 'weak';

  /** Preserved from the original Insight. */
  timestamp: Date;

  /**
   * Metric that produced this concern, extracted from the insight's
   * rule-specific data. Null when the rule does not report a single
   * metric (e.g. a malformed or future insight shape).
   */
  sourceMetric: string | null;

  /**
   * Rule-agnostic view of the measurement. Consumers that need
   * "observed vs expected" should read this rather than parsing
   * `data`, whose shape varies by rule.
   */
  reading: InsightReading;

  /**
   * Raw, rule-specific structured data from the insight. Shape varies
   * by ruleId — see the rule implementations for the exact keys.
   */
  data: Record<string, unknown>;
}

/**
 * Structural shape this service needs from a flock. Kept intentionally
 * narrow (not the real `Flock` entity) so this service can be tested,
 * or fed preloaded data, without depending on TypeORM entities.
 */
interface FlockLike {
  id: string;

  name?: string | null;

  status: FlockStatus;

  currentCount?: number | string | null;
}

@Injectable()
export class FarmFlockPerformanceService {
  private readonly logger = new Logger(FarmFlockPerformanceService.name);

  constructor(
    private readonly flockService: FlockService,

    private readonly insightService: InsightService,
  ) {}

  // ==========================================================================
  // SINGLE FLOCK
  // ==========================================================================

  /**
   * Evaluate one flock.
   *
   * This is the canonical entry point for flock performance.
   *
   * Portfolio and other application-facing services should consume
   * this result instead of implementing their own scoring logic.
   */
  async evaluateFlock(
    flockId: string,
    farmId: string,
  ): Promise<FlockPerformance> {
    const flock = await this.flockService.getFlock(flockId, farmId);

    const evaluation = await this.insightService.getFlockEvaluation(
      flockId,
      farmId,
    );

    return this.buildFlockPerformance(flock, evaluation);
  }

  // ==========================================================================
  // FARM
  // ==========================================================================

  /**
   * Evaluate every operational flock belonging to a farm.
   *
   * ACTIVE:
   *   Included.
   *
   * SUSPENDED:
   *   Included because suspension may represent an operational problem.
   *
   * CLOSED:
   *   Excluded from performance evaluation but retained in structural counts.
   *
   * @param preloadedFlocks
   *   Optional. If the caller (e.g. PortfolioService) has already
   *   fetched this farm's flocks, pass them here to avoid querying
   *   the same rows again.
   */
  async evaluateFarm(
    farmId: string,
    preloadedFlocks?: FlockLike[],
  ): Promise<FarmFlockPerformance> {
    const flocks =
      preloadedFlocks ?? (await this.flockService.getFlocksForFarms([farmId]));

    const activeFlocks = flocks.filter(
      (flock) => flock.status === FlockStatus.ACTIVE,
    );

    const suspendedFlocks = flocks.filter(
      (flock) => flock.status === FlockStatus.SUSPENDED,
    );

    const closedFlocks = flocks.filter(
      (flock) => flock.status === FlockStatus.CLOSED,
    );

    const evaluableFlocks = flocks.filter(
      (flock) =>
        flock.status === FlockStatus.ACTIVE ||
        flock.status === FlockStatus.SUSPENDED,
    );

    if (!evaluableFlocks.length) {
      return {
        farmId,

        flocks: {
          total: flocks.length,
          active: activeFlocks.length,
          suspended: suspendedFlocks.length,
          closed: closedFlocks.length,
        },

        birds: {
          total: 0,
          active: activeFlocks.reduce(
            (sum, flock) => sum + Number(flock.currentCount ?? 0),
            0,
          ),
          atRisk: 0,
        },

        performance: {
          score: null,
          evaluatedFlocks: 0,
          healthyFlocks: 0,
          attentionFlocks: 0,
          criticalFlocks: 0,
        },

        insights: {
          total: 0,
          actionable: 0,
          critical: 0,
          high: 0,
        },

        flocksPerformance: [],

        evaluatedAt: new Date(),
      };
    }

    /**
     * Evaluate each flock independently.
     *
     * Promise.allSettled intentionally prevents one malformed flock
     * from destroying the entire farm command center.
     */
    const settled = await Promise.allSettled(
      evaluableFlocks.map(async (flock) => {
        const evaluation = await this.insightService.getFlockEvaluation(
          flock.id,
          farmId,
        );

        return this.buildFlockPerformance(flock, evaluation);
      }),
    );

    const performances: FlockPerformance[] = [];

    for (const result of settled) {
      if (result.status === 'fulfilled') {
        performances.push(result.value);
      } else {
        this.logger.error(
          `Failed to evaluate flock for farm ${farmId}`,
          result.reason instanceof Error
            ? result.reason.stack
            : String(result.reason),
        );
      }
    }

    /**
     * Birds belonging to operational flocks.
     *
     * Closed flocks are intentionally excluded.
     */
    const operationalBirds = evaluableFlocks.reduce(
      (sum, flock) => sum + Number(flock.currentCount ?? 0),
      0,
    );

    const activeBirds = activeFlocks.reduce(
      (sum, flock) => sum + Number(flock.currentCount ?? 0),
      0,
    );

    /**
     * At-risk birds are based on the evaluated health state,
     * not simply on the presence of any insight.
     */
    const atRiskBirds = performances
      .filter((performance) => performance.health.status !== 'healthy')
      .reduce((sum, performance) => sum + performance.currentBirds, 0);

    const scores = performances.map(
      (performance) => performance.performanceScore,
    );

    const healthyFlocks = performances.filter(
      (performance) => performance.health.status === 'healthy',
    ).length;

    const attentionFlocks = performances.filter(
      (performance) => performance.health.status === 'attention',
    ).length;

    const criticalFlocks = performances.filter(
      (performance) => performance.health.status === 'critical',
    ).length;

    const totalInsights = performances.reduce(
      (sum, performance) => sum + performance.insights.total,
      0,
    );

    const actionableInsights = performances.reduce(
      (sum, performance) => sum + performance.insights.actionable,
      0,
    );

    const criticalInsights = performances.reduce(
      (sum, performance) => sum + performance.insights.critical,
      0,
    );

    const highInsights = performances.reduce(
      (sum, performance) => sum + performance.insights.high,
      0,
    );

    return {
      farmId,

      flocks: {
        total: flocks.length,
        active: activeFlocks.length,
        suspended: suspendedFlocks.length,
        closed: closedFlocks.length,
      },

      birds: {
        total: operationalBirds,
        active: activeBirds,
        atRisk: atRiskBirds,
      },

      performance: {
        score: this.average(scores),

        evaluatedFlocks: performances.length,

        healthyFlocks,

        attentionFlocks,

        criticalFlocks,
      },

      insights: {
        total: totalInsights,

        actionable: actionableInsights,

        critical: criticalInsights,

        high: highInsights,
      },

      flocksPerformance: performances.sort(
        (a, b) => a.performanceScore - b.performanceScore,
      ),

      evaluatedAt: new Date(),
    };
  }

  // ==========================================================================
  // MULTI-FARM
  // ==========================================================================

  /**
   * Evaluate multiple farms concurrently.
   *
   * Failed farms are skipped so one broken farm does not destroy
   * the entire portfolio.
   *
   * @param flocksByFarm
   *   Optional map of farmId -> already-fetched flocks for that farm.
   */
  async evaluateFarms(
    farmIds: string[],
    flocksByFarm?: Map<string, FlockLike[]>,
  ): Promise<FarmFlockPerformance[]> {
    if (!farmIds.length) {
      return [];
    }

    const settled = await Promise.allSettled(
      farmIds.map((farmId) =>
        this.evaluateFarm(farmId, flocksByFarm?.get(farmId)),
      ),
    );

    const performances: FarmFlockPerformance[] = [];

    for (let index = 0; index < settled.length; index++) {
      const result = settled[index];

      if (result.status === 'fulfilled') {
        performances.push(result.value);
      } else {
        this.logger.error(
          `Failed to evaluate farm ${farmIds[index]}`,
          result.reason instanceof Error
            ? result.reason.stack
            : String(result.reason),
        );
      }
    }

    return performances;
  }

  // ==========================================================================
  // BUILD FLOCK PERFORMANCE
  // ==========================================================================

  private buildFlockPerformance(
    flock: FlockLike,
    evaluation: FlockEvaluation,
  ): FlockPerformance {
    const insights = evaluation.insights;

    const activeInsights = insights.filter(
      (insight) => insight.status === InsightStatus.ACTIVE,
    );

    const actionable = activeInsights.filter((insight) => insight.isActionable);

    const critical = activeInsights.filter(
      (insight) => insight.severity === InsightSeverity.CRITICAL,
    );

    const high = activeInsights.filter(
      (insight) => insight.severity === InsightSeverity.HIGH,
    );

    const medium = activeInsights.filter(
      (insight) => insight.severity === InsightSeverity.MEDIUM,
    );

    const low = activeInsights.filter(
      (insight) => insight.severity === InsightSeverity.LOW,
    );

    return {
      flockId: flock.id,

      flockName: flock.name ?? null,

      status: flock.status,

      currentBirds: Number(flock.currentCount ?? 0),

      assessable: !evaluation.insufficientHistory,

      recordsLogged: evaluation.recordsLogged,

      performanceScore: this.calculatePerformanceScore(activeInsights),

      health: this.calculateHealthStatus(activeInsights),

      insights: {
        total: activeInsights.length,

        actionable: actionable.length,

        critical: critical.length,

        high: high.length,

        medium: medium.length,

        low: low.length,
      },

      categories: {
        production: this.categoryPerformance(
          activeInsights,
          InsightCategory.PRODUCTION,
        ),

        feed: this.categoryPerformance(activeInsights, InsightCategory.FEED),

        health: this.categoryPerformance(
          activeInsights,
          InsightCategory.HEALTH,
        ),

        growth: this.categoryPerformance(
          activeInsights,
          InsightCategory.GROWTH,
        ),
      },

      topConcerns: this.buildTopConcerns(activeInsights),

      allConcerns: this.buildAllConcerns(activeInsights),

      evaluatedAt: new Date(),
    };
  }

  // ==========================================================================
  // PERFORMANCE SCORE
  // ==========================================================================

  /**
   * Canonical operational performance score.
   *
   * This score is designed for command-center prioritization.
   *
   * It is NOT a scientific poultry production index.
   *
   * Scoring:
   *
   * CRITICAL = -30
   * HIGH     = -20
   * MEDIUM   = -10
   * LOW      =  -3
   * INFO     =   0
   *
   * Multiple insights are cumulative, but the score is bounded
   * between 0 and 100.
   */
  private calculatePerformanceScore(insights: Insight[]): number {
    if (!insights.length) {
      return 100;
    }

    let score = 100;

    for (const insight of insights) {
      switch (insight.severity) {
        case InsightSeverity.CRITICAL:
          score -= 30;
          break;

        case InsightSeverity.HIGH:
          score -= 20;
          break;

        case InsightSeverity.MEDIUM:
          score -= 10;
          break;

        case InsightSeverity.LOW:
          score -= 3;
          break;

        case InsightSeverity.INFO:
        default:
          break;
      }
    }

    return this.round(Math.max(0, Math.min(100, score)), 1);
  }

  // ==========================================================================
  // HEALTH
  // ==========================================================================

  /**
   * Health status is based on severity, not merely on whether
   * an insight is actionable.
   *
   * A LOW-severity actionable insight should still appear in the
   * attention feed, but it should not automatically make the flock
   * itself unhealthy.
   */
  private calculateHealthStatus(
    insights: Insight[],
  ): FlockPerformance['health'] {
    const critical = insights.some(
      (insight) => insight.severity === InsightSeverity.CRITICAL,
    );

    const high = insights.some(
      (insight) => insight.severity === InsightSeverity.HIGH,
    );

    const medium = insights.some(
      (insight) => insight.severity === InsightSeverity.MEDIUM,
    );

    let status: 'healthy' | 'attention' | 'critical';

    if (critical) {
      status = 'critical';
    } else if (high || medium) {
      status = 'attention';
    } else {
      status = 'healthy';
    }

    /**
     * Mortality risk is deliberately based on HEALTH-category
     * insights only.
     *
     * A growth or feed warning should not automatically become
     * a mortality warning.
     */
    const healthInsights = insights.filter(
      (insight) => insight.category === InsightCategory.HEALTH,
    );

    const highestHealthSeverity = this.highestSeverity(healthInsights);

    let mortalityRisk: 'normal' | 'elevated' | 'critical';

    if (highestHealthSeverity === InsightSeverity.CRITICAL) {
      mortalityRisk = 'critical';
    } else if (
      highestHealthSeverity === InsightSeverity.HIGH ||
      highestHealthSeverity === InsightSeverity.MEDIUM
    ) {
      mortalityRisk = 'elevated';
    } else {
      mortalityRisk = 'normal';
    }

    return {
      status,
      mortalityRisk,
    };
  }

  // ==========================================================================
  // CATEGORY PERFORMANCE
  // ==========================================================================

  private categoryPerformance(
    insights: Insight[],
    category: InsightCategory,
  ): CategoryPerformance {
    const categoryInsights = insights.filter(
      (insight) => insight.category === category,
    );

    if (!categoryInsights.length) {
      return {
        status: 'no_data',

        insightCount: 0,

        actionable: false,

        highestSeverity: null,
      };
    }

    const highestSeverity = this.highestSeverity(categoryInsights);

    let status: 'healthy' | 'attention' | 'critical';

    if (highestSeverity === InsightSeverity.CRITICAL) {
      status = 'critical';
    } else if (
      highestSeverity === InsightSeverity.HIGH ||
      highestSeverity === InsightSeverity.MEDIUM ||
      highestSeverity === InsightSeverity.LOW
    ) {
      status = 'attention';
    } else {
      status = 'healthy';
    }

    return {
      status,

      insightCount: categoryInsights.length,

      actionable: categoryInsights.some((insight) => insight.isActionable),

      highestSeverity,
    };
  }

  // ==========================================================================
  // CONCERNS
  // ==========================================================================

  /**
   * Actionable concerns only, ranked by severity. Feeds
   * PortfolioService's `attention` array.
   *
   * There is intentionally no cap here. Bounding the list for
   * display belongs to the presentation layer.
   */
  private buildTopConcerns(insights: Insight[]): PerformanceConcern[] {
    return [...insights]
      .filter((insight) => insight.isActionable)
      .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
      .map((insight) => this.toConcern(insight));
  }

  /**
   * Every active insight, actionable or not, ranked by severity.
   *
   * This preserves informational insights as well as actionable
   * insights, giving downstream consumers access to the complete
   * evaluated insight set.
   */
  private buildAllConcerns(insights: Insight[]): PerformanceConcern[] {
    return [...insights]
      .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
      .map((insight) => this.toConcern(insight));
  }

  /**
   * Convert an Insight into a PerformanceConcern without losing
   * the structured measurement behind it.
   *
   * v2 note: `Insight.data` is rule-specific, so we do not try to
   * force it into a single shape. `reading` is a rule-agnostic view
   * produced by the adapter; `data` is passed through raw for
   * consumers that know which rule they are looking at.
   */
  private toConcern(insight: Insight): PerformanceConcern {
    const reading = readInsight(insight);

    return {
      kind: insight.kind,

      category: String(insight.category),

      severity: insight.severity,

      title: insight.title,

      description: insight.description,

      isActionable: insight.isActionable,

      evidenceStrength: insight.evidenceStrength,

      timestamp: insight.timestamp,

      sourceMetric: reading.metric,

      reading,

      data: insight.data,
    };
  }

  // ==========================================================================
  // HELPERS
  // ==========================================================================

  private highestSeverity(insights: Insight[]): InsightSeverity | null {
    if (!insights.length) {
      return null;
    }

    return insights.reduce<InsightSeverity>(
      (highest, insight) =>
        SEVERITY_RANK[insight.severity] > SEVERITY_RANK[highest]
          ? insight.severity
          : highest,
      InsightSeverity.INFO,
    );
  }

  private average(values: number[]): number | null {
    if (!values.length) {
      return null;
    }

    return this.round(
      values.reduce((sum, value) => sum + value, 0) / values.length,
      1,
    );
  }

  private round(value: number, decimals = 2): number {
    const factor = 10 ** decimals;

    return Math.round(value * factor) / factor;
  }
}
