import { Injectable, Logger } from '@nestjs/common';

import { FlockStatus } from '../../flock/enums';
import {
  evaluateRulesDetailed,
  RuleContext,
} from '../rules/health-rules';
import {
  getAlertsMode,
  getFarmTimezone,
} from '../rules/health-rules.config';
import { todayInTimezone } from '../utils/dates';
import { FlockSignalReader } from './flock-signal-reader.service';
import { HealthAlertsService, ReconcileSummary } from './health-alerts.service';

/** Days of history pulled per evaluation: the 7-day baseline + slack. */
const HISTORY_DAYS = 14;
const SWEEP_BATCH_SIZE = 200;

export interface EvaluationSummary extends ReconcileSummary {
  flockId: string;
  evaluated: boolean;
  skippedReason?: string;
  mode: 'shadow' | 'live';
  rulesFired: string[];
}

@Injectable()
export class HealthEvaluationService {
  private readonly logger = new Logger(HealthEvaluationService.name);

  constructor(
    private readonly reader: FlockSignalReader,
    private readonly alerts: HealthAlertsService,
  ) {}

  async evaluateFlock(
    flockId: string,
    opts: { asOf?: string } = {},
  ): Promise<EvaluationSummary> {
    const mode = getAlertsMode();
    const empty = { created: 0, updated: 0, autoResolved: 0, rulesFired: [] };

    const flock = await this.reader.getFlockSnapshot(flockId);
    if (!flock) {
      return { flockId, evaluated: false, skippedReason: 'flock_not_found', mode, ...empty };
    }
    if (flock.status === FlockStatus.CLOSED) {
      return { flockId, evaluated: false, skippedReason: 'flock_closed', mode, ...empty };
    }

    // "Today" is the FARM's calendar day, not the server's.
    const asOf = opts.asOf ?? todayInTimezone(getFarmTimezone());
    const points = await this.reader.getDailyPoints(flock, asOf, HISTORY_DAYS);

    const ctx: RuleContext = {
      flockId: flock.id,
      flockType: flock.type,
      placementDate: flock.placementDate,
      asOf,
    };
    const outcome = evaluateRulesDetailed(points, ctx);

    const summary = await this.alerts.reconcileFlock(flock, outcome.results, {
      asOf,
      mode,
      signalRulesEvaluated: outcome.signalRulesEvaluated,
    });

    return {
      flockId,
      evaluated: true,
      mode,
      rulesFired: outcome.results.map((r) => r.ruleKey),
      ...summary,
    };
  }

  /**
   * INTEGRATION ENTRY POINT for flock-records. Call (or wire an event
   * listener that calls) this after a record is submitted, approved or
   * edited. Never throws: evaluating alerts must not break the record write
   * that triggered it.
   */
  async onRecordChanged(flockId: string): Promise<void> {
    try {
      await this.evaluateFlock(flockId);
    } catch (error) {
      this.logger.error(
        `Health evaluation failed for flock ${flockId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Nightly sweep over every active flock on every farm. Same contract as
   * InventoryService.runDailySweep / VaccinationService.processScheduledVaccinations:
   * a plain method for YOUR existing scheduler/Bull processor to call.
   * Per-flock failures are isolated and counted.
   */
  async runDailySweep(): Promise<{
    checked: number;
    evaluated: number;
    failed: number;
    alertsCreated: number;
    alertsAutoResolved: number;
  }> {
    let checked = 0;
    let evaluated = 0;
    let failed = 0;
    let alertsCreated = 0;
    let alertsAutoResolved = 0;
    let lastId: string | null = null;

    for (;;) {
      const ids = await this.reader.listActiveFlockIds(lastId, SWEEP_BATCH_SIZE);
      if (ids.length === 0) break;

      for (const id of ids) {
        checked += 1;
        try {
          const s = await this.evaluateFlock(id);
          if (s.evaluated) evaluated += 1;
          alertsCreated += s.created;
          alertsAutoResolved += s.autoResolved;
        } catch (error) {
          failed += 1;
          this.logger.error(
            `Sweep failed for flock ${id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
            error instanceof Error ? error.stack : undefined,
          );
        }
      }

      lastId = ids[ids.length - 1];
      if (ids.length < SWEEP_BATCH_SIZE) break;
    }

    return { checked, evaluated, failed, alertsCreated, alertsAutoResolved };
  }
}