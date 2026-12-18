import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { Flock } from '../../flock/entities/flock.entity';
import { FlockRecord } from '../../flock-records/entities/flock-record.entity';
import { SymptomTag } from '../enums/health.enums';
import { MortalityBreakdownEntry } from './mortality-breakdown-entry.entity';

/**
 * Structured health observations for ONE daily flock record.
 *
 * Deliberately a separate table keyed to the record rather than columns on
 * FlockRecord: the health module depends on flock-records, never the other
 * way round, so flock-records needs no change to ship this.
 */
@Entity('health_observations')
export class HealthObservation extends BaseEntity {
  /** Denormalised from flock → house → farm so every health query can be
   *  scoped by farm without a three-table join. */
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'uuid' })
  flockId!: string;

  @ManyToOne(() => Flock, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'flockId' })
  flock!: Flock;

  @Column({ type: 'uuid', unique: true })
  flockRecordId!: string;

  @OneToOne(() => FlockRecord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'flockRecordId' })
  flockRecord!: FlockRecord;

  @Column({
    type: 'enum',
    enum: SymptomTag,
    array: true,
    default: '{}',
  })
  symptomTags!: SymptomTag[];

  @Column({ type: 'varchar', length: 500, nullable: true })
  behaviourNotes!: string | null;

  /** References (URLs / storage keys) only — upload handling lives elsewhere. */
  @Column({ type: 'text', array: true, default: '{}' })
  photoUrls!: string[];

  @Column({ type: 'uuid' })
  updatedById!: string;

  @OneToMany(() => MortalityBreakdownEntry, (e) => e.observation, {
    cascade: true,
  })
  mortalityBreakdown!: MortalityBreakdownEntry[];
}
