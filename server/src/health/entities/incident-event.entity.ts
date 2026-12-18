import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { IncidentEventType } from '../enums/health.enums';
import { HealthIncident } from './health-incident.entity';

/**
 * APPEND-ONLY incident timeline. There is intentionally no update or delete
 * path anywhere in the module: corrections are new events. That is what
 * makes the timeline trustworthy as a record for a vet — or an inspector.
 */
@Entity('incident_events')
@Index('IDX_incident_event_timeline', ['incidentId', 'createdAt'])
@Index(
  'UQ_incident_event_client_request',
  ['incidentId', 'clientRequestId'],
  {
    unique: true,
    where: `"clientRequestId" IS NOT NULL`,
  },
)
export class IncidentEvent extends BaseEntity {
  @Column({ type: 'uuid' })
  incidentId!: string;

  @ManyToOne(() => HealthIncident, (i) => i.events, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'incidentId' })
  incident!: HealthIncident;

  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'enum', enum: IncidentEventType })
  type!: IncidentEventType;

  @Column({ type: 'text', nullable: true })
  message!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  data!: Record<string, unknown> | null;

  /** null = written by the system (e.g. alert linked automatically). */
  @Column({ type: 'uuid', nullable: true })
  actorId!: string | null;

  @Column({ type: 'varchar', length: 150 })
  actorName!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  clientRequestId!: string | null;
}