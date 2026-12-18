import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { Flock } from '../../flock/entities/flock.entity';
import { HealthIncident } from './health-incident.entity';

/** Incident scope: which flocks are affected. */
@Entity('incident_flocks')
@Unique('UQ_incident_flock', ['incidentId', 'flockId'])
export class IncidentFlock extends BaseEntity {
  @Column({ type: 'uuid' })
  incidentId!: string;

  @ManyToOne(() => HealthIncident, (i) => i.flocks, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'incidentId' })
  incident!: HealthIncident;

  @Column({ type: 'uuid' })
  flockId!: string;

  @ManyToOne(() => Flock, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'flockId' })
  flock!: Flock;
}
