import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { IncidentEvent } from '../entities/incident-event.entity';
import { IncidentEventType } from '../enums/health.enums';

export interface TimelineEntry {
  incidentId: string;
  farmId: string;
  type: IncidentEventType;
  message?: string | null;
  data?: Record<string, unknown> | null;
  /** null = system-generated. */
  actor: { id: string; name: string } | null;
  clientRequestId?: string | null;
}

/**
 * The ONLY writer of incident_events, and it only inserts. There is no
 * update or delete anywhere in the module: a correction is a new event.
 */
@Injectable()
export class IncidentTimelineService {
  async append(manager: EntityManager, e: TimelineEntry): Promise<IncidentEvent> {
    const repo = manager.getRepository(IncidentEvent);
    return repo.save(
      repo.create({
        incidentId: e.incidentId,
        farmId: e.farmId,
        type: e.type,
        message: e.message ?? null,
        data: e.data ?? null,
        actorId: e.actor?.id ?? null,
        actorName: e.actor?.name ?? 'AgroSense',
        clientRequestId: e.clientRequestId ?? null,
      }),
    );
  }
}