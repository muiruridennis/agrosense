import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';

import { FlockService } from '../../flock/flock.service';
import { flockDisplayName } from '../../flock-records/utils/flock-label.util';
import { HealthAlert } from '../entities/health-alert.entity';
import { AlertStatus, OPEN_ALERT_STATUSES } from '../enums/health.enums';
import {
  canDismissAlert,
  canViewShadowAlerts,
  HealthActor,
} from '../health-permissions';
import { AlertListQueryDto } from '../dtos/health-alert.dto';
import { buildAlertContent } from '../rules/health-messages';
import {
  AlertsMode,
  DEFAULT_RULE_CONFIG,
  RULESET_VERSION,
} from '../rules/health-rules.config';
import { RuleResult, severityRank } from '../rules/health-rules';
import { planReconcile } from '../rules/reconcile-plan';
import { FlockSnapshot } from './flock-signal-reader.service';
import { HealthNotificationService } from './health-notification.service';
import { resolveUserReferences } from '../../common/utils/user-reference.util';

export interface ReconcileSummary {
  created: number;
  updated: number;
  autoResolved: number;
}

export interface AlertTouchOutcome {
  changed: boolean;
  upgraded: boolean;
  alert: HealthAlert | null;
}

export function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; driverError?: { code?: string } };
  return e?.code === '23505' || e?.driverError?.code === '23505';
}

const toEvidence = (r: RuleResult) => ({
  ruleVersion: RULESET_VERSION,
  triggerDate: r.triggerDate,
  observed: r.observed,
  baseline: r.baseline,
  thresholds: r.thresholds,
  dataQuality: r.dataQuality,
});

@Injectable()
export class HealthAlertsService {
  private readonly logger = new Logger(HealthAlertsService.name);

  constructor(
    @InjectRepository(HealthAlert)
    private readonly alertRepo: Repository<HealthAlert>,
    private readonly notifier: HealthNotificationService,
    private readonly flockService: FlockService,
  ) {}

  /** Throws NotFound/Forbidden unless the flock exists and belongs to the farm. */
  async assertFlockInFarm(flockId: string, farmId: string): Promise<void> {
    await this.flockService.getFlock(flockId, farmId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // RECONCILE — desired-state. Idempotent: running it twice with the same
  // input changes nothing the second time.
  // ═══════════════════════════════════════════════════════════════════════

  async reconcileFlock(
    flock: FlockSnapshot,
    results: RuleResult[],
    opts: {
      asOf: string;
      mode: AlertsMode;
      signalRulesEvaluated: boolean;
    },
  ): Promise<ReconcileSummary> {
    const isShadow = opts.mode === 'shadow';

    const summary: ReconcileSummary = {
      created: 0,
      updated: 0,
      autoResolved: 0,
    };

    const createdAlerts: HealthAlert[] = [];
    const escalatedAlerts: HealthAlert[] = [];

    const open = await this.alertRepo.find({
      where: {
        flockId: flock.id,
        isShadow,
        status: In([...OPEN_ALERT_STATUSES]),
      },
    });

    const openById = new Map(open.map((alert) => [alert.id, alert]));

    const plan = planReconcile(open, results, {
      asOf: opts.asOf,
      signalRulesEvaluated: opts.signalRulesEvaluated,
      autoResolveClearDays: DEFAULT_RULE_CONFIG.autoResolveClearDays,
    });

    // 1. Create individual alerts and collect notification candidates.
    for (const result of plan.create) {
      const content = buildAlertContent(result);

      try {
        const saved = await this.alertRepo.save(
          this.alertRepo.create({
            farmId: flock.farmId,
            flockId: flock.id,
            ruleKey: result.ruleKey,
            ruleVersion: RULESET_VERSION,
            severity: result.severity,
            status: AlertStatus.ACTIVE,
            isShadow,
            firstSeenOn: result.triggerDate,
            lastSeenOn: result.triggerDate,
            occurrences: 1,
            title: content.title,
            summary: content.summary,
            evidence: toEvidence(result),
            lastEvidence: null,
            explanation: content.explanation,
          }),
        );

        summary.created += 1;
        createdAlerts.push(saved);
      } catch (error) {
        // A concurrent evaluation may have created the same alert.
        if (!isUniqueViolation(error)) {
          throw error;
        }
      }
    }

    // 2. Update existing alerts and collect severity escalations.
    for (const { alertId, result } of plan.touch) {
      const existing = openById.get(alertId);

      if (!existing) continue;

      const outcome = await this.touch(existing, result);

      if (!outcome.changed) continue;

      summary.updated += 1;

      if (outcome.upgraded && outcome.alert) {
        escalatedAlerts.push(outcome.alert);
      }
    }

    // 3. Resolve alerts that are no longer triggered.
    for (const alertId of plan.resolve) {
      const alert = openById.get(alertId);

      if (!alert) continue;

      alert.status = AlertStatus.RESOLVED;
      alert.resolvedAt = new Date();
      alert.resolutionType = 'auto_cleared';

      await this.alertRepo.save(alert);

      summary.autoResolved += 1;
    }

    // 4. Notify once after reconciliation has completed.
    // The notification service separates WARNING and URGENT delivery.
    // Shadow alerts and INFO alerts are excluded there.
    if (!isShadow && (createdAlerts.length > 0 || escalatedAlerts.length > 0)) {
      await this.notifier.notifyAlertBatch(
        [...createdAlerts, ...escalatedAlerts],
        { flockName: flock.name ?? undefined },
      );
    }

    return summary;
  }

  /**
   * Same condition seen again: bump counters, never rewrite `evidence`.
   * Does NOT notify — the caller batches and notifies once.
   */
  private async touch(
    existing: HealthAlert,
    result: RuleResult,
  ): Promise<AlertTouchOutcome> {
    let changed = false;

    const upgraded =
      severityRank(result.severity) > severityRank(existing.severity);

    if (existing.lastSeenOn !== result.triggerDate) {
      existing.lastSeenOn = result.triggerDate;
      existing.occurrences += 1;
      existing.lastEvidence = toEvidence(result);
      changed = true;
    }

    if (upgraded) {
      existing.lastEvidence = {
        ...toEvidence(result),
        severityRaisedFrom: existing.severity,
      };
      existing.severity = result.severity;
      changed = true;
    }

    if (!changed) {
      return { changed: false, upgraded: false, alert: null };
    }

    const saved = await this.alertRepo.save(existing);

    return { changed: true, upgraded, alert: saved };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ
  // ═══════════════════════════════════════════════════════════════════════

  async list(farmId: string, actor: HealthActor, q: AlertListQueryDto) {
    const includeShadow = q.includeShadow === true;
    if (includeShadow && !canViewShadowAlerts(actor)) {
      throw new ForbiddenException(
        'Only owners and managers can view shadow alerts',
      );
    }

    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 25));

    const qb = this.alertRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.flock', 'f')
      .leftJoinAndSelect('f.house', 'h')
      .where('a.farmId = :farmId', { farmId });

    // Shadow alerts are invisible unless a manager explicitly asks.
    // With includeShadow=true, both real and shadow alerts are returned.
    if (!includeShadow) {
      qb.andWhere('a.isShadow = false');
    }

    if (q.status) {
      qb.andWhere('a.status = :status', { status: q.status });
    } else {
      qb.andWhere('a.status IN (:...open)', { open: [...OPEN_ALERT_STATUSES] });
    }
    if (q.severity)
      qb.andWhere('a.severity = :severity', { severity: q.severity });
    if (q.flockId) qb.andWhere('a.flockId = :flockId', { flockId: q.flockId });

    qb.addSelect(
      `CASE a.severity WHEN 'urgent' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END`,
      'severity_rank',
    )
      .orderBy('severity_rank', 'ASC')
      .addOrderBy('a.createdAt', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit);

    const [rows, total] = await qb.getManyAndCount();
    const actorMap = await resolveUserReferences(
      this.alertRepo.manager,
      rows.map((a) => a.acknowledgedById),
    );
    return {
      data: rows.map((a) => this.toResponse(a, actorMap)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async get(farmId: string, actor: HealthActor, alertId: string) {
    const alert = await this.getScoped(farmId, alertId, true);
    if (alert.isShadow && !canViewShadowAlerts(actor)) {
      throw new NotFoundException('Alert not found');
    }
    return this.toResponse(alert);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // LIFECYCLE
  // ═══════════════════════════════════════════════════════════════════════

  async acknowledge(farmId: string, actor: HealthActor, alertId: string) {
    const alert = await this.getScoped(farmId, alertId);
    if (alert.isShadow && !canViewShadowAlerts(actor)) {
      throw new NotFoundException('Alert not found');
    }
    if (alert.status === AlertStatus.ACKNOWLEDGED)
      return this.toResponse(alert);
    if (alert.status !== AlertStatus.ACTIVE) {
      throw new ConflictException(
        `A ${alert.status} alert cannot be acknowledged`,
      );
    }

    const result = await this.alertRepo.update(
      { id: alertId, farmId, status: AlertStatus.ACTIVE },
      {
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedAt: new Date(),
        acknowledgedById: actor.id,
      },
    );
    if (!result.affected) {
      throw new ConflictException('Alert was changed by someone else — reload');
    }
    return this.get(farmId, actor, alertId);
  }

  async dismiss(
    farmId: string,
    actor: HealthActor,
    alertId: string,
    reason: string,
  ) {
    if (!canDismissAlert(actor)) {
      throw new ForbiddenException(
        'Only owners and managers can dismiss alerts',
      );
    }
    const alert = await this.getScoped(farmId, alertId);
    if (
      !(OPEN_ALERT_STATUSES as readonly AlertStatus[]).includes(alert.status)
    ) {
      throw new ConflictException(
        `A ${alert.status} alert cannot be dismissed`,
      );
    }

    const result = await this.alertRepo.update(
      { id: alertId, farmId, status: In([...OPEN_ALERT_STATUSES]) },
      {
        status: AlertStatus.DISMISSED,
        dismissedAt: new Date(),
        dismissedById: actor.id,
        dismissReason: reason.trim(),
      },
    );
    if (!result.affected) {
      throw new ConflictException('Alert was changed by someone else — reload');
    }
    return this.get(farmId, actor, alertId);
  }

  /**
   * Called by HealthIncidentsService inside ITS transaction when an incident
   * is opened from an alert. Alerts never depend on incidents (one-way).
   */
  async markConverted(
    manager: EntityManager,
    farmId: string,
    alertId: string,
    incidentId: string,
  ): Promise<HealthAlert> {
    const repo = manager.getRepository(HealthAlert);
    const alert = await repo.findOne({ where: { id: alertId, farmId } });
    if (!alert) throw new NotFoundException('Alert not found');

    if (
      !(OPEN_ALERT_STATUSES as readonly AlertStatus[]).includes(alert.status)
    ) {
      throw new ConflictException(
        `A ${alert.status} alert cannot be converted to an incident`,
      );
    }
    const result = await repo.update(
      { id: alertId, farmId, status: In([...OPEN_ALERT_STATUSES]) },
      { status: AlertStatus.CONVERTED, incidentId },
    );
    if (!result.affected) {
      throw new ConflictException('Alert was changed by someone else — reload');
    }
    return alert;
  }

  /** For incident creation: a farm-scoped lookup. */
  async getAlertForConversion(
    farmId: string,
    alertId: string,
    actor: HealthActor,
  ): Promise<HealthAlert> {
    const alert = await this.alertRepo.findOne({
      where: { id: alertId, farmId },
    });
    // Shadow alerts are invisible to workers — don't even confirm they exist.
    if (!alert || (alert.isShadow && !canViewShadowAlerts(actor))) {
      throw new NotFoundException('Alert not found');
    }
    return alert;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // INTERNAL
  // ═══════════════════════════════════════════════════════════════════════

  private async getScoped(
    farmId: string,
    alertId: string,
    withFlock = false,
  ): Promise<HealthAlert> {
    const alert = await this.alertRepo.findOne({
      where: { id: alertId, farmId },
      relations: withFlock ? { flock: { house: true } } : undefined,
    });
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  private toResponse(
    a: HealthAlert,
    actorMap: Map<
      string,
      import('../../common/dto/user-reference.dto').UserReferenceDto
    > = new Map(),
  ) {
    return {
      id: a.id,
      flockId: a.flockId,
      flock: a.flock
        ? {
            id: a.flock.id,
            name: a.flock.name ?? null,
            displayName: flockDisplayName(a.flock.name, String(a.flock.type)),
            type: String(a.flock.type),
            house: a.flock.house
              ? { id: a.flock.house.id, name: a.flock.house.name }
              : null,
          }
        : null,
      ruleKey: a.ruleKey,
      ruleVersion: a.ruleVersion,
      severity: a.severity,
      status: a.status,
      isShadow: a.isShadow,
      title: a.title,
      summary: a.summary,
      firstSeenOn: a.firstSeenOn,
      lastSeenOn: a.lastSeenOn,
      occurrences: a.occurrences,
      evidence: a.evidence,
      lastEvidence: a.lastEvidence,
      explanation: a.explanation,
      acknowledgedAt: a.acknowledgedAt,
      acknowledgedById: a.acknowledgedById,
      acknowledgedBy: a.acknowledgedById
        ? (actorMap.get(a.acknowledgedById) ?? null)
        : null,
      resolvedAt: a.resolvedAt,
      resolutionType: a.resolutionType,
      dismissedAt: a.dismissedAt,
      dismissReason: a.dismissReason,
      incidentId: a.incidentId,
      createdAt: a.createdAt,
    };
  }
}
