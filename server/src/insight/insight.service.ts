// insight/insight.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';

import {
  ActingUser,
  FlockEvaluation,
  Insight,
  InsightStatus,
} from './insight.types';
import { InsightEngineService } from './insight-engine.service';
import { InsightActionsService } from './insight-actions.service';
import { FlockService } from '../flock/flock.service';
import { Semaphore } from './utils/semaphore';

type ActionStatus = Exclude<InsightStatus, InsightStatus.ACTIVE>;

/** Max flock evaluations in flight per process, across ALL callers. */
const MAX_CONCURRENT_EVALUATIONS = 8;

export type FlockEvaluationOutcome =
  | { flockId: string; ok: true; evaluation: FlockEvaluation }
  | { flockId: string; ok: false; error: unknown };

/**
 * Facade over the engine and the action store.
 *
 * Two kinds of caller:
 *  - API / single flock: getFlockInsights (verifies the flock exists).
 *  - Internal fan-out (dashboards, scoring): evaluateFlocks (bounded,
 *    failure-isolated, no per-flock existence check).
 *
 * Insights are recomputed, not stored, so acting on one re-evaluates the
 * flock to validate it.
 */
@Injectable()
export class InsightService {
  private readonly limiter = new Semaphore(MAX_CONCURRENT_EVALUATIONS);

  constructor(
    private readonly engine: InsightEngineService,
    private readonly actions: InsightActionsService,
    private readonly flockService: FlockService,
  ) {}

  /**
   * Insights PLUS coverage, so a caller can tell "nothing is wrong" from
   * "nothing could be evaluated". Use this for anything user-facing.
   */
  async getFlockEvaluation(
    flockId: string,
    farmId: string,
  ): Promise<FlockEvaluation> {
    // Confirms the flock exists and belongs to the farm before doing work.
    await this.flockService.getFlock(flockId, farmId);
    return this.limiter.run(() => this.engine.evaluate(flockId, farmId));
  }

  async getFlockInsights(flockId: string, farmId: string): Promise<Insight[]> {
    return (await this.getFlockEvaluation(flockId, farmId)).insights;
  }

  /**
   * Evaluate many flocks of one farm. One flock failing never fails the
   * rest; every flock gets an outcome, in input order.
   *
   * Caller contract: `flockIds` come from a trusted source that already
   * scoped them to `farmId` (e.g. FlockService.getFlocksForFarms). They
   * are not re-verified here.
   */
  async evaluateFlocks(
    farmId: string,
    flockIds: string[],
  ): Promise<FlockEvaluationOutcome[]> {
    return Promise.all(
      flockIds.map(async (flockId): Promise<FlockEvaluationOutcome> => {
        try {
          const evaluation = await this.limiter.run(() =>
            this.engine.evaluate(flockId, farmId),
          );
          return { flockId, ok: true, evaluation };
        } catch (error) {
          return { flockId, ok: false, error };
        }
      }),
    );
  }

  acknowledgeInsight(
    flockId: string,
    farmId: string,
    insightId: string,
    actor: ActingUser,
    note?: string,
  ): Promise<Insight> {
    return this.actOnInsight(
      flockId, farmId, insightId, actor, InsightStatus.ACKNOWLEDGED, note,
    );
  }

  dismissInsight(
    flockId: string,
    farmId: string,
    insightId: string,
    actor: ActingUser,
    note?: string,
  ): Promise<Insight> {
    return this.actOnInsight(
      flockId, farmId, insightId, actor, InsightStatus.DISMISSED, note,
    );
  }

  resolveInsight(
    flockId: string,
    farmId: string,
    insightId: string,
    actor: ActingUser,
    note?: string,
  ): Promise<Insight> {
    return this.actOnInsight(
      flockId, farmId, insightId, actor, InsightStatus.RESOLVED, note,
    );
  }

  private async actOnInsight(
    flockId: string,
    farmId: string,
    insightId: string,
    actor: ActingUser,
    status: ActionStatus,
    note?: string,
  ): Promise<Insight> {
    const insights = await this.getFlockInsights(flockId, farmId);
    const insight = insights.find((i) => i.id === insightId);
    if (!insight) {
      throw new NotFoundException(
        'Insight not found, or it is no longer active for this flock',
      );
    }

    const saved = await this.actions.record({
      farmId,
      flockId,
      fingerprint: insight.fingerprint,
      status,
      severity: insight.severity,
      actor,
      note: note ?? null,
    });

    return {
      ...insight,
      status,
      isActionable: false,
      actionTakenAt: saved.actedAt,
      actionTakenBy: actor,
      actionNote: saved.note ?? undefined,
    };
  }
}