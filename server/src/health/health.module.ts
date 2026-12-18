import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FlockModule } from '../flock/flock.module';
import { FarmMembersModule } from '../farm-members/farm-members.module';
import { NotificationModule } from '../notifications/notifications.module';
import { FlockRecordsModule } from '../flock-records/flock-records.module';

import { HealthObservation } from './entities/health-observation.entity';
import { MortalityBreakdownEntry } from './entities/mortality-breakdown-entry.entity';
import { HealthAlert } from './entities/health-alert.entity';
import { HealthIncident } from './entities/health-incident.entity';
import { IncidentFlock } from './entities/incident-flock.entity';
import { IncidentEvent } from './entities/incident-event.entity';
import { IncidentTask } from './entities/incident-task.entity';
import { TreatmentCourse } from './entities/treatment-course.entity';

import { FlockSignalReader } from './services/flock-signal-reader.service';
import { HealthNotificationService } from './services/health-notification.service';
import { HealthAlertsService } from './services/health-alerts.service';
import { HealthEvaluationService } from './services/health-evaluation.service';
import { HealthObservationsService } from './services/health-observations.service';
import { HealthIncidentsService } from './services/health-incidents.service';
import { IncidentTimelineService } from './services/incident-timeline.service';
import { TreatmentsService } from './services/treatments.service';
import { HealthDashboardService } from './services/health-dashboard.service';
import {
  NoopTreatmentInventory,
  TREATMENT_INVENTORY_PORT,
} from './services/treatment-inventory.port';

import { HealthObservationsController } from './controllers/health-observations.controller';
import { HealthAlertsController } from './controllers/health-alerts.controller';
import { HealthIncidentsController } from './controllers/health-incidents.controller';
import { TreatmentsController } from './controllers/treatments.controller';
import { HealthDashboardController } from './controllers/health-dashboard.controller';
import { HealthRecordEventsListener } from './services/health-record-events.listener';

/**
 * HealthModule
 *
 * Early warning (rules → alerts), structured daily observations, incident
 * response, and record-only treatment/withdrawal tracking.
 *
 * DEPENDENCY RULES
 *  • Depends on FlockModule, FarmMembersModule, NotificationModule.
 *  • Reads flock + flock-record tables ONLY through FlockSignalReader
 *    (read-only; the one swap point if FlockRecordsModule grows a query API).
 *  • FlockRecordsModule must NEVER import this module. To trigger an
 *    evaluation after a record changes, flock-records calls (or emits an
 *    event handled by) HealthEvaluationService.onRecordChanged(flockId).
 *  • Alerts never depend on incidents: HealthIncidentsService calls
 *    HealthAlertsService.markConverted, not the other way round.
 *
 * SAFETY DEFAULTS
 *  • Alerts run in SHADOW mode (HEALTH_ALERTS_MODE !== 'live'): stored for
 *    validation, never notified, hidden from farmers. See rules config.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      HealthObservation,
      MortalityBreakdownEntry,
      HealthAlert,
      HealthIncident,
      IncidentFlock,
      IncidentEvent,
      IncidentTask,
      TreatmentCourse,
    ]),
    FlockModule,
    FarmMembersModule,
    NotificationModule,
    FlockRecordsModule,
  ],
  controllers: [
    HealthObservationsController,
    HealthAlertsController,
    HealthIncidentsController,
    TreatmentsController,
    HealthDashboardController,
  ],
  providers: [
    FlockSignalReader,
    HealthNotificationService,
    HealthAlertsService,
    HealthEvaluationService,
    HealthObservationsService,
    IncidentTimelineService,
    HealthIncidentsService,
    HealthRecordEventsListener,
    TreatmentsService,
    HealthDashboardService,
    { provide: TREATMENT_INVENTORY_PORT, useClass: NoopTreatmentInventory },
  ],
  exports: [
    // other modules (sales, analytics, flock-records hook) consume these:
    HealthEvaluationService, // onRecordChanged(), runDailySweep()
    TreatmentsService, // getFlockWithdrawalStatus(), getActiveWithdrawals()
    HealthAlertsService,
    HealthIncidentsService,
  ],
})
export class HealthModule {}
