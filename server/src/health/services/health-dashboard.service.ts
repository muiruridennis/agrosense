import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FlockService } from '../../flock/flock.service';
import { FlockStatus } from '../../flock/enums';
import { flockDisplayName } from '../../flock-records/utils/flock-label.util';
import { HealthIncident } from '../entities/health-incident.entity';
import { HealthAlert } from '../entities/health-alert.entity';
import {
  AlertSeverity,
  IncidentSeverity,
  IncidentStatus,
  OPEN_ALERT_STATUSES,
} from '../enums/health.enums';
import { HealthActor } from '../health-permissions';
import { FlockSignalReader } from './flock-signal-reader.service';
import { HealthAlertsService } from './health-alerts.service';
import { TreatmentsService } from './treatments.service';

/**
 * One call, one screen: everything that needs a farm manager's attention
 * today. Each section is independent, so one failing query is cheap to
 * isolate later; for now they run in parallel.
 */
@Injectable()
export class HealthDashboardService {
  constructor(
    @InjectRepository(HealthAlert)
    private readonly alertRepo: Repository<HealthAlert>,
    @InjectRepository(HealthIncident)
    private readonly incidentRepo: Repository<HealthIncident>,
    private readonly alerts: HealthAlertsService,
    private readonly treatments: TreatmentsService,
    private readonly flockService: FlockService,
    private readonly reader: FlockSignalReader,
  ) {}

  async getOverview(farmId: string, actor: HealthActor, date: string) {
    const [
      alertCounts,
      topAlerts,
      incidentCounts,
      recentIncidents,
      withdrawals,
      missing,
    ] = await Promise.all([
      this.countAlerts(farmId),
      // Managers see top alerts INCLUDING shadow alerts so validation
      // surfaces them. `includeShadow=true` is gated inside list() — a
      // worker who somehow reaches here still gets only real alerts.
      this.alerts.list(farmId, actor, { limit: 5, includeShadow: true }),
      this.countIncidents(farmId),
      this.recentOpenIncidents(farmId),
      this.treatments.getActiveWithdrawals(farmId, date),
      this.missingRecords(farmId, date),
    ]);

    return {
      date,
      alerts: {
        // alertCounts = { counts, shadowCount } — flatten explicitly.
        counts: alertCounts.counts,
        shadowCount: alertCounts.shadowCount,
        top: topAlerts.data,
      },
      incidents: { counts: incidentCounts, recent: recentIncidents },
      withdrawals,
      missingRecords: missing,
    };
  }

  private async countAlerts(farmId: string) {
    const [real, shadow] = await Promise.all([
      this.alertRepo
        .createQueryBuilder('a')
        .select('a.severity', 'severity')
        .addSelect('COUNT(*)', 'count')
        .where('a.farmId = :farmId AND a.isShadow = false', { farmId })
        .andWhere('a.status IN (:...open)', { open: [...OPEN_ALERT_STATUSES] })
        .groupBy('a.severity')
        .getRawMany(),
      this.alertRepo
        .createQueryBuilder('a')
        .select('a.severity', 'severity')
        .addSelect('COUNT(*)', 'count')
        .where('a.farmId = :farmId AND a.isShadow = true', { farmId })
        .andWhere('a.status IN (:...open)', { open: [...OPEN_ALERT_STATUSES] })
        .groupBy('a.severity')
        .getRawMany(),
    ]);

    const realCounts = { urgent: 0, warning: 0, info: 0, total: 0 };
    for (const r of real) {
      realCounts[r.severity] = parseInt(r.count, 10);
      realCounts.total += parseInt(r.count, 10);
    }
    const shadowCounts = { urgent: 0, warning: 0, info: 0, total: 0 };
    for (const r of shadow) {
      shadowCounts[r.severity] = parseInt(r.count, 10);
      shadowCounts.total += parseInt(r.count, 10);
    }

    return { counts: realCounts, shadowCount: shadowCounts };
  }

  private async countIncidents(farmId: string) {
    const rows = await this.incidentRepo
      .createQueryBuilder('i')
      .select('i.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('i.farmId = :farmId AND i.status != :closed', {
        farmId,
        closed: IncidentStatus.CLOSED,
      })
      .groupBy('i.status')
      .getRawMany<{ status: IncidentStatus; count: string }>();

    const byStatus: Partial<Record<IncidentStatus, number>> = {};
    let open = 0;
    for (const r of rows) {
      const n = parseInt(r.count, 10);
      byStatus[r.status] = n;
      open += n;
    }
    return { open, byStatus };
  }

  private async recentOpenIncidents(farmId: string) {
    const rows = await this.incidentRepo
      .createQueryBuilder('i')
      .where('i.farmId = :farmId AND i.status != :closed', {
        farmId,
        closed: IncidentStatus.CLOSED,
      })
      .addSelect(
        `CASE i.severity WHEN '${IncidentSeverity.HIGH}' THEN 0 WHEN '${IncidentSeverity.MODERATE}' THEN 1 ELSE 2 END`,
        'sev_rank',
      )
      .orderBy('sev_rank', 'ASC')
      .addOrderBy('i.createdAt', 'DESC')
      .limit(5)
      .getMany();

    return rows.map((i) => ({
      id: i.id,
      title: i.title,
      status: i.status,
      severity: i.severity,
      createdAt: i.createdAt,
    }));
  }

  private async missingRecords(farmId: string, date: string) {
    const active = await this.flockService.getFlocks(
      farmId,
      FlockStatus.ACTIVE,
    );
    const logged = await this.reader.getRecordedFlockIds(
      active.map((f) => f.id),
      date,
    );
    const missing = active
      .filter((f) => !logged.has(f.id))
      .map((f) => ({
        flockId: f.id,
        displayName: flockDisplayName(f.name, String(f.type)),
        house: { id: f.house.id, name: f.house.name },
      }))
      .sort(
        (a, b) =>
          a.house.name.localeCompare(b.house.name) ||
          a.displayName.localeCompare(b.displayName),
      );

    return {
      activeFlocks: active.length,
      loggedCount: active.length - missing.length,
      missing,
    };
  }
}