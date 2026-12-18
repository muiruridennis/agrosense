// health/services/health-record-events.listener.ts   (FULL version of the module)
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { FLOCK_RECORD_CHANGED } from '../../flock-records/flock-record.events';
import type { FlockRecordChangedEvent } from '../../flock-records/flock-record.events';
import { HealthEvaluationService } from './health-evaluation.service';

/**
 * Re-evaluates a flock's health alerts whenever one of its records changes
 * what health can see (submitted, approved, flagged, edited, deleted).
 *
 * Runs async, so the farmer's request is already finished by the time this
 * starts; and onRecordChanged() never throws, so a failure here can only be
 * a log line — never a failed or rolled-back record.
 *
 * Several changes in quick succession just mean several evaluations. That is
 * safe: evaluation is idempotent (running it twice changes nothing the
 * second time) and reads one flock's last 14 days.
 */
@Injectable()
export class HealthRecordEventsListener {
  constructor(private readonly evaluation: HealthEvaluationService) {}
  private readonly logger = new Logger(HealthRecordEventsListener.name);

  @OnEvent(FLOCK_RECORD_CHANGED, { async: true })
  async handle(event: FlockRecordChangedEvent): Promise<void> {
    this.logger.log(
      `LISTENER FIRED: ${event.reason} for flock ${event.flockId}`,
    );

    await this.evaluation.onRecordChanged(event.flockId);
  }
}
