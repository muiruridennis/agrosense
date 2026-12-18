import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  Unique,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { Flock } from '../../flock/entities/flock.entity';
import { User } from '../../users/entities/user.entity';
import { EggCollection } from './egg-collection.entity';
import { GrowthRecord } from './growth-record.entity';
import { RecordStatus } from '../enums/record-status.enum';
import { FlockRecordConsumption } from './flock-record-consumption.entity';

@Entity('flock_records')
@Unique('UQ_flock_record_date', ['flockId', 'recordDate'])
export class FlockRecord extends BaseEntity {
  // ─── RELATIONSHIP ──────────────────────────────────────────────────────

  @Column({ type: 'uuid' })
  flockId!: string;

  @ManyToOne(() => Flock, (flock) => flock.records, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'flockId' })
  flock!: Flock;

  // ─── WORKFLOW ─────────────────────────────────────────────────────────
  // Population/cost effects apply on the DRAFT→SUBMITTED→APPROVED
  // transition to APPROVED only — see FlockRecordsService.reviewRecord.
  // A record stays fully "invisible" to the flock's live numbers until
  // someone other than its author has confirmed it (owner excepted).

  @Column({ type: 'enum', enum: RecordStatus, default: RecordStatus.DRAFT })
  status!: RecordStatus;

  /** Who authored this record. Set once at creation, immutable — this is
   *  the "own" in every permission check, and what a UI shows as
   *  "Logged by". Never trust a client-supplied value for this: it must
   *  come from the authenticated request, not the DTO. */
  @Column({ type: 'uuid' })
  createdById!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy!: User;

  /** When the draft→submitted transition happened. Null while still draft. */
  @Column({ type: 'timestamptz', nullable: true })
  submittedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  submittedById!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'submittedById' })
  submittedBy!: User | null;

  @Column({ type: 'uuid', nullable: true })
  reviewedById!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewedById' })
  reviewedBy!: User | null;

  @Column({ type: 'timestamptz', nullable: true })
  reviewedAt!: Date | null;

  /** Required when the review decision is "flag", forbidden otherwise —
   *  same required-when pattern as cullingReason. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  reviewNote!: string | null;

  // ─── RECORD DATE ──────────────────────────────────────────────────────

  @Column({ type: 'date' })
  recordDate!: Date;

  // ─── POPULATION ───────────────────────────────────────────────────────

  @Column({ type: 'int', default: 0 })
  mortalityCount!: number;

  @Column({ type: 'int', default: 0 })
  cullingCount!: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  cullingReason!: string | null;

  // ─── FEED ─────────────────────────────────────────────────────────────

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 3,
  })
  feedConsumedKg!: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  feedType!: string | null;

  // ─── WATER ────────────────────────────────────────────────────────────

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  
  waterConsumedLitres!: number | null;
  @OneToMany(
    () => FlockRecordConsumption,
    (consumption) => consumption.flockRecord,
    { cascade: ['insert', 'update'] },
  )
  consumptions!: FlockRecordConsumption[];

  @OneToOne(() => EggCollection, (eggCollection) => eggCollection.flockRecord, {
    cascade: true,
    eager: true,
    nullable: true,
  })
  eggCollection!: EggCollection | null;

  @OneToOne(() => GrowthRecord, (growthRecord) => growthRecord.flockRecord, {
    cascade: true,
    eager: true,
    nullable: true,
  })
  growthRecord!: GrowthRecord | null;

  // ─── HEALTH ───────────────────────────────────────────────────────────

  @Column({ type: 'int', default: 0 })
  sickCount!: number;

  @Column({ type: 'text', nullable: true })
  healthNotes!: string | null;

  // ─── ENVIRONMENT ──────────────────────────────────────────────────────

  @Column({
    type: 'decimal',
    precision: 4,
    scale: 1,
    nullable: true,
  })
  houseTemperatureCelsius!: number | null;

  // ─── NOTES ────────────────────────────────────────────────────────────

  @Column({ type: 'text', nullable: true })
  notes!: string | null;
}
