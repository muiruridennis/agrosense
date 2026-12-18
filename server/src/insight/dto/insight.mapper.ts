// insight/dto/insight.mapper.ts

import { FlockEvaluation, Insight, InsightKind } from '../insight.types';
import { RULE_ID } from '../insight.types';
import { readInsight } from '../insight-reading.adapter';
import {
  EvidenceBasis,
  FlockInsightsResponse,
  InsightActionDto,
  InsightConcern,
  InsightDto,
} from './insight.dto';

const DATA_QUALITY_KINDS: ReadonlySet<InsightKind> = new Set<InsightKind>([
  'data',
  'quality',
]);

export interface InsightMapOptions {
  /** Resolved by the caller when it knows it (portfolio routes). */
  farmName?: string | null;
}

/** Internal Insight → the public contract. The ONLY place that shape is built. */
export function toInsightDto(
  insight: Insight,
  options: InsightMapOptions = {},
): InsightDto {
  const ctx = insight.context;
  if (!ctx.farmId || !ctx.flockId) {
    // The engine always sets these; failing loudly beats a UI with holes.
    throw new Error(`Insight ${insight.id} has no farm/flock context`);
  }

  const reading = readInsight(insight);

  return {
    id: insight.id,
    concern: concernOf(insight.kind),
    kind: insight.kind,
    ruleId: insight.ruleId,
    category: insight.category,
    severity: insight.severity,
    status: insight.status,
    isActionable: insight.isActionable,

    title: insight.title,
    description: insight.description,
    interpretation: insight.interpretation ?? null,
    suggestedFocus: insight.suggestedFocus ?? null,

    evidence: {
      strength: insight.evidenceStrength,
      basis: evidenceBasisOf(insight),
    },

    metric: reading.metric,
    reading,

    farm: { id: ctx.farmId, name: options.farmName ?? null },
    house: { id: ctx.houseId ?? null },
    flock: {
      id: ctx.flockId,
      name: ctx.flockName ?? null,
      type: ctx.type ?? null,
      breed: ctx.breed ?? null,
      ageDays: ctx.age ?? null,
    },

    dataThrough: insight.dataThrough
      ? insight.dataThrough.toISOString().slice(0, 10)
      : null,
    evaluatedAt: insight.timestamp.toISOString(),

    action: actionOf(insight),
  };
}

export function toFlockInsightsResponse(
  flockId: string,
  evaluation: FlockEvaluation,
  options: InsightMapOptions = {},
): FlockInsightsResponse {
  const insights = evaluation.insights.map((i) => toInsightDto(i, options));
  return {
    flockId,
    evaluatedAt: (evaluation.insights[0]?.timestamp ?? new Date()).toISOString(),
    insights,
    coverage: {
      insufficientHistory: evaluation.insufficientHistory,
      evaluatedCategories: [...evaluation.evaluatedCategories],
    },
  };
}

// ─── helpers ──────────────────────────────────────────────────────────────

function concernOf(kind: InsightKind): InsightConcern {
  return DATA_QUALITY_KINDS.has(kind) ? 'data-quality' : 'flock';
}

function actionOf(insight: Insight): InsightActionDto | null {
  if (!insight.actionTakenAt || !insight.actionTakenBy) return null;
  return {
    takenAt: insight.actionTakenAt.toISOString(),
    takenBy: {
      id: insight.actionTakenBy.id,
      fullName: insight.actionTakenBy.fullName,
    },
    note: insight.actionNote ?? null,
  };
}

/**
 * What the finding was measured against. Declared per rule, because the
 * rule decides the yardstick; correlated insights report it per side.
 * Unknown rules yield null rather than a guess.
 */
function evidenceBasisOf(insight: Insight): EvidenceBasis | null {
  switch (insight.ruleId) {
    case RULE_ID.ZERO_ANOMALY:
    case RULE_ID.STALE_RECORDS:
    case RULE_ID.REPEATED_VALUES:
      return 'records';

    case RULE_ID.THRESHOLD_CROSSING:
    case RULE_ID.STILL_OUTSIDE_RANGE:
    case RULE_ID.GROWTH_OFF_CURVE:
      return 'benchmark';

    case RULE_ID.SUSTAINED_DEVIATION:
    case RULE_ID.RATE_OF_CHANGE:
    case RULE_ID.WEEKLY_PRODUCTION_DROP:
      return 'flock-history';

    case RULE_ID.CORRELATED_DEVIATION:
      return correlatedBasis(insight.data);

    default:
      return null;
  }
}

function correlatedBasis(data: Record<string, unknown>): EvidenceBasis | null {
  const sides = [data['primary'], data['secondary']].map((side) =>
    typeof side === 'object' && side !== null
      ? (side as Record<string, unknown>)['basis']
      : undefined,
  );
  if (sides.some((b) => b !== 'flock' && b !== 'benchmark')) return null;
  if (sides.every((b) => b === 'flock')) return 'flock-history';
  if (sides.every((b) => b === 'benchmark')) return 'benchmark';
  return 'mixed';
}