// insight/insight-engine.service.ts

import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';

import {
  FlockEvaluation,
  Insight,
  InsightStatus,
  RULE_ID,
  SEVERITY_RANK,
} from './insight.types';
import { SignalExtractorService } from './signals/signal-extractor.service';
import { MetricName, SignalBag } from './signals/signal.types';
import { InsightRule, RuleOutput } from './rules/rule.types';
import { INSIGHT_RULES } from './rules/rule.registry';
import { InsightActionsService } from './insight-actions.service';
import { InsightAction } from './entities/insight-actions.entity';
import { isActionInForce } from './insight-action.policy';

/**
 * The engine.
 *
 * Pipeline: signals → rules → deduplicated insights → annotated with
 * persisted user actions. Returns a small list, usually empty.
 *
 * Identity: an insight's fingerprint is (farm, flock, kind, metrics) —
 * deliberately NOT the rule id. Which rule happens to win today must not
 * change the insight's identity, or acknowledgements would vanish when
 * the winner flips.
 */

/** Bump to deliberately orphan all previously stored actions. */
const FINGERPRINT_VERSION = 'v2';

@Injectable()
export class InsightEngineService {
  private readonly logger = new Logger(InsightEngineService.name);
  constructor(
    private readonly extractor: SignalExtractorService,
    private readonly actions: InsightActionsService,
    @Inject(INSIGHT_RULES) private readonly rules: InsightRule[],
  ) {
    this.assertRegistryIsValid();
  }

  /**
   * Fail fast at startup. A rule that is declared but never registered
   * would silently do nothing, and two rules sharing an id would corrupt
   * each other's fingerprints.
   */
  private assertRegistryIsValid(): void {
    const ids = this.rules.map((rule) => rule.id);

    const duplicates = [
      ...new Set(ids.filter((id, i) => ids.indexOf(id) !== i)),
    ];
    if (duplicates.length) {
      throw new Error(`Duplicate insight rule ids: ${duplicates.join(', ')}`);
    }

    const missing = Object.values(RULE_ID).filter((id) => !ids.includes(id));
    if (missing.length) {
      throw new Error(
        `Insight rules declared in RULE_ID but not registered in rule.registry.ts: ${missing.join(', ')}`,
      );
    }
  }

  async evaluateFlock(flockId: string, farmId: string): Promise<Insight[]> {
    return (await this.evaluate(flockId, farmId)).insights;
  }

  /**
   * Insights plus coverage. Use this when "no insights" must be told
   * apart from "nothing could be evaluated" (dashboards, scoring).
   */
  async evaluate(flockId: string, farmId: string): Promise<FlockEvaluation> {
    const bag = await this.extractor.extractSignals(flockId, farmId);

    // Insufficient history: no insights, full stop.
    if (bag.insufficientHistory) {
      return {
        insights: [],
        evaluatedCategories: [],
        insufficientHistory: true,
        recordsLogged: bag.recordsLogged,
      };
    }

    return {
      insights: await this.buildInsights(bag, flockId, farmId),
      evaluatedCategories: [...new Set(bag.signals.map((s) => s.category))],
      insufficientHistory: false,
      recordsLogged: bag.recordsLogged,
    };
  }

  private async buildInsights(
    bag: SignalBag,
    flockId: string,
    farmId: string,
  ): Promise<Insight[]> {
    const candidates = this.runRules(bag);
    if (!candidates.length) return [];

    const winners = this.dedupe(candidates);

    const withFingerprints = winners.map((output) => ({
      output,
      fingerprint: this.fingerprint(output, farmId, flockId),
    }));

    const actions = await this.actions.findByFingerprints(
      farmId,
      withFingerprints.map((w) => w.fingerprint),
    );

    const now = new Date();
    return withFingerprints
      .map(({ output, fingerprint }) =>
        this.toInsight(output, fingerprint, actions.get(fingerprint), bag, now),
      )
      .sort(
        (a, b) =>
          SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
          a.title.localeCompare(b.title),
      );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // RULES
  // ═══════════════════════════════════════════════════════════════════════

  /** One broken rule must not take down the rest. */
  private runRules(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];
    for (const rule of this.rules) {
      try {
        outputs.push(...rule.evaluate(bag));
      } catch (err) {
        this.logger.error(
          `Rule ${rule.id} failed for flock ${bag.scope.flockId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
          err instanceof Error ? err.stack : undefined,
        );
      }
    }
    return outputs;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // DEDUPLICATION
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Highest priority first; a candidate is dropped when an already-kept
   * (higher or equal priority) candidate covers ALL of its metrics.
   *
   *  - Same metric set  → the better rule wins (duplicates collapse).
   *  - Multi-metric story covering a single metric → the story wins
   *    (e.g. "feed down + mortality up" absorbs "mortality crossed").
   *  - A critical single reading (zero feed) is NOT absorbed by a
   *    lower-priority story that merely mentions the same metric.
   */
  private dedupe(candidates: RuleOutput[]): RuleOutput[] {
    // Insights about the DATA never compete with insights about the flock.
    const standalone = candidates.filter((c) => c.standalone);
    const competing = candidates.filter((c) => !c.standalone);

    const sorted = [...competing].sort(
      (a, b) =>
        b.priority - a.priority ||
        SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
        a.ruleId.localeCompare(b.ruleId),
    );

    const kept: Array<{ output: RuleOutput; metrics: Set<MetricName> }> = [];
    for (const output of sorted) {
      const metrics = this.metricsOf(output);
      const covered = kept.some((k) =>
        [...metrics].every((m) => k.metrics.has(m)),
      );
      if (!covered) kept.push({ output, metrics });
    }
    return [...kept.map((k) => k.output), ...standalone];
  }

  private metricsOf(output: RuleOutput): Set<MetricName> {
    return new Set<MetricName>([
      output.primary.metric,
      ...output.secondary.map((s) => s.metric),
    ]);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // FINGERPRINT
  // ═══════════════════════════════════════════════════════════════════════

  private fingerprint(
    output: RuleOutput,
    farmId: string,
    flockId: string,
  ): string {
    const metrics = [...this.metricsOf(output)].sort().join('+');
    const key = [
      FINGERPRINT_VERSION,
      farmId,
      flockId,
      output.kind,
      metrics,
    ].join(':');
    return createHash('sha256').update(key).digest('hex').slice(0, 32);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // TO API SHAPE
  // ═══════════════════════════════════════════════════════════════════════

  private toInsight(
    output: RuleOutput,
    fingerprint: string,
    action: InsightAction | undefined,
    bag: SignalBag,
    now: Date,
  ): Insight {
    const scope = output.primary.scope;
    const inForce = action
      ? isActionInForce(action, output.severity, now)
      : false;
    const status = inForce && action ? action.status : InsightStatus.ACTIVE;

    return {
      id: fingerprint,
      fingerprint,
      ruleId: output.ruleId,
      kind: output.kind,
      category: output.category,
      severity: output.severity,
      status,

      title: output.title,
      description: output.description,
      interpretation: output.interpretation,
      suggestedFocus: output.suggestedFocus,

      evidenceStrength: output.evidenceStrength,
      data: output.data,

      context: {
        breed: scope.breed,
        age: scope.ageDays,
        type: scope.flockType,
        farmId: scope.farmId,
        houseId: scope.houseId ?? undefined,
        flockId: scope.flockId,
        flockName: scope.flockName ?? undefined,
      },

      timestamp: bag.generatedAt,
      dataThrough: output.primary.latestDataDate,
      isActionable: status === InsightStatus.ACTIVE,

      actionTakenAt: inForce && action ? action.actedAt : undefined,
      actionTakenBy:
        inForce && action
          ? { id: action.actedById, fullName: action.actedByName }
          : undefined,
      actionNote: inForce && action ? (action.note ?? undefined) : undefined,
    };
  }
}
