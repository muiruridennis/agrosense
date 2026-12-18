import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { MortalityCause } from '../enums/health.enums';
import { HealthObservation } from './health-observation.entity';

/**
 * Invariant (enforced in HealthObservationsService): the counts of one
 * observation sum to at most the daily record's mortalityCount. The
 * remainder is "cause unknown" and is never stored.
 */
@Entity('mortality_breakdown_entries')
@Unique('UQ_mortality_breakdown_cause', ['observationId', 'cause'])
export class MortalityBreakdownEntry extends BaseEntity {
  @Column({ type: 'uuid' })
  observationId!: string;

  @ManyToOne(() => HealthObservation, (o) => o.mortalityBreakdown, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'observationId' })
  observation!: HealthObservation;

  @Column({ type: 'enum', enum: MortalityCause })
  cause!: MortalityCause;

  @Column({ type: 'int' })
  count!: number;
}