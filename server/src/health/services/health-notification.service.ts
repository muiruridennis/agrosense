import { Injectable, Logger } from '@nestjs/common';

import { NotificationService } from '../../notifications/notifications.service';
import { NotificationChannel } from '../../notifications/entities/notification-delivery.entity';
import { NotificationPriority } from '../../notifications/enums';
import { FarmMembersService } from '../../farm-members/farm-members.service';
import { FarmMemberRole } from '../../farm-members/entities/farm-member.entity';

import {
  AlertSeverity,
  HEALTH_ALERT_REFERENCE_TYPE,
  HEALTH_INCIDENT_REFERENCE_TYPE,
  HEALTH_TASK_REFERENCE_TYPE,
  HealthNotificationType,
} from '../enums/health.enums';
import { HealthAlert } from '../entities/health-alert.entity';
import { HealthIncident } from '../entities/health-incident.entity';
import { IncidentTask } from '../entities/incident-task.entity';

/**
 * Every method here is BEST-EFFORT: a notification failure is logged and
 * swallowed, never thrown. A health write (alert, incident, task) has
 * already committed by the time we get here, and must not be rolled back
 * or reported as failed because an SMS gateway hiccuped.
 */
@Injectable()
export class HealthNotificationService {
  private readonly logger = new Logger(HealthNotificationService.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly farmMembersService: FarmMembersService,
  ) {}
private async getResponders(farmId: string) {
  const members =
    await this.farmMembersService.findActiveMembersForNotification(farmId);

  return members.filter(
    (m) =>
      m.role === FarmMemberRole.OWNER ||
      m.role === FarmMemberRole.MANAGER,
  );
}

  /**
   * One notification per severity bucket per responder — not per alert.
   * WARNING alerts are in-app only; URGENT alerts also fire SMS.
   * Shadow and INFO alerts are silent.
   */
  async notifyAlertBatch(
    alerts: HealthAlert[],
    ctx?: { flockName?: string },
  ): Promise<void> {
    if (alerts.length === 0) return;

    // Never notify shadow alerts.
    const realAlerts = alerts.filter((alert) => !alert.isShadow);

    if (realAlerts.length === 0) return;

    // INFO alerts are intentionally silent.
    const warningAlerts = realAlerts.filter(
      (alert) => alert.severity === AlertSeverity.WARNING,
    );

    const urgentAlerts = realAlerts.filter(
      (alert) => alert.severity === AlertSeverity.URGENT,
    );

    // Nothing to notify.
    if (warningAlerts.length === 0 && urgentAlerts.length === 0) {
      return;
    }

    const farmId = realAlerts[0].farmId;

    // Name the flock in the title when the batch is single-flock.
    const distinctFlockIds = new Set(realAlerts.map((a) => a.flockId));
    const isSingleFlock = distinctFlockIds.size === 1;
    const flockSuffix =
      isSingleFlock && ctx?.flockName
        ? ` — ${ctx.flockName}`
        : !isSingleFlock
          ? ` across ${distinctFlockIds.size} flocks`
          : '';

    try {
      // Resolve responders once for the entire batch.
      const responders = await this.getResponders(farmId);

      for (const member of responders) {
        // WARNING: one consolidated in-app notification.
        if (warningAlerts.length > 0) {
          try {
            const count = warningAlerts.length;
            const titleBase =
              count === 1 ? '1 health warning' : `${count} health warnings`;

            await this.notificationService.send(member.userId, {
              farmId,
              title: `${titleBase}${flockSuffix}`,
              body:
                count === 1
                  ? warningAlerts[0].summary
                  : `${count} new or escalated health warnings need your attention. Open AgroSense to review them.`,
              channels: [NotificationChannel.IN_APP],
              priority: NotificationPriority.HIGH,
              category: HealthNotificationType.ALERT,
              data: {
                alertIds: warningAlerts.map((alert) => alert.id),
                flockId: warningAlerts[0].flockId,
                count,
                severity: AlertSeverity.WARNING,
              },
              reference: {
                id: warningAlerts[0].id,
                type: HEALTH_ALERT_REFERENCE_TYPE,
              },
            });
          } catch (error) {
            this.logSwallowed(
              'warning-alert-batch',
              warningAlerts[0].id,
              error,
            );
          }
        }

        // URGENT: immediate in-app + SMS.
        if (urgentAlerts.length > 0) {
          try {
            const count = urgentAlerts.length;
            const titleBase =
              count === 1
                ? '1 urgent health alert'
                : `${count} urgent health alerts`;

            await this.notificationService.send(member.userId, {
              farmId,
              title: `${titleBase}${flockSuffix}`,
              body:
                count === 1
                  ? urgentAlerts[0].summary
                  : `${count} urgent health alerts require immediate attention. Open AgroSense to review them.`,
              channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
              priority: NotificationPriority.HIGH,
              category: HealthNotificationType.ALERT,
              data: {
                alertIds: urgentAlerts.map((alert) => alert.id),
                flockId: urgentAlerts[0].flockId,
                count,
                severity: AlertSeverity.URGENT,
              },
              reference: {
                id: urgentAlerts[0].id,
                type: HEALTH_ALERT_REFERENCE_TYPE,
              },
            });
          } catch (error) {
            this.logSwallowed('urgent-alert-batch', urgentAlerts[0].id, error);
          }
        }
      }
    } catch (error) {
      this.logSwallowed('alert-batch', realAlerts[0].id, error);
    }
  }

  async notifyIncidentOpened(
    incident: HealthIncident,
    openedById: string,
  ): Promise<void> {
    try {
      const responders = await this.getResponders(incident.farmId);
      for (const member of responders) {
        if (member.userId === openedById) continue;
        try {
          await this.notificationService.send(member.userId, {
            farmId: incident.farmId,
            title: 'Health incident opened',
            body: incident.title,
            channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
            priority: NotificationPriority.HIGH,
            category: HealthNotificationType.INCIDENT_OPENED,
            data: { incidentId: incident.id, severity: incident.severity },
            reference: {
              id: incident.id,
              type: HEALTH_INCIDENT_REFERENCE_TYPE,
            },
          });
        } catch (error) {
          this.logSwallowed('incident', incident.id, error);
        }
      }
    } catch (error) {
      this.logSwallowed('incident', incident.id, error);
    }
  }

  async notifyTaskAssigned(
    task: IncidentTask,
    assignedToId: string,
    assignedById: string,
  ): Promise<void> {
    if (assignedToId === assignedById) return;
    try {
      await this.notificationService.send(assignedToId, {
        farmId: task.farmId,
        title: 'Health task assigned to you',
        body: task.title,
        channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
        priority: NotificationPriority.HIGH,
        category: HealthNotificationType.TASK_ASSIGNED,
        data: { taskId: task.id, incidentId: task.incidentId },
        reference: { id: task.id, type: HEALTH_TASK_REFERENCE_TYPE },
      });
    } catch (error) {
      this.logSwallowed('task', task.id, error);
    }
  }

  private logSwallowed(kind: string, id: string, error: unknown): void {
    this.logger.error(
      `Failed to send ${kind} notification for ${id}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}