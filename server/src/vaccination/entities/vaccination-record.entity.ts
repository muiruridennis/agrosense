import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { Flock } from '../../flock/entities/flock.entity';
import { VaccinationRoute } from '../enums/vaccination-route.enum';
import { BaseEntity } from '../../common/entities/base.entity';
import { VaccinationSchedule } from './vaccination-schedule.entity';

/**
 * What was actually administered. The vaccination history of a flock.
 *
 * Records are VOIDED, never deleted: a vaccination history that can be
 * erased is not a history. Voided records stay on file with who and why,
 * and are excluded from coverage.
 *
 * Dose is free text exactly as entered. The system never suggests a dose.
 */
@Entity('vaccination_records')
@Index('IDX_vac_record_flock_date', ['flockId', 'vaccinationDate'])
@Index('IDX_vac_record_schedule', ['scheduleId'])
// An offline retry with the same clientRequestId returns the original.
@Index('UQ_vac_record_client_request', ['flockId', 'clientRequestId'], {
  unique: true,
  where: `"clientRequestId" IS NOT NULL`,
})
export class VaccinationRecord extends BaseEntity {
  @Column({ type: 'uuid' })
  flockId: string;

  @ManyToOne(() => Flock, (flock) => flock.vaccinationRecords, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'flockId' })
  flock: Flock;

  @Column({ type: 'uuid', nullable: true })
  scheduleId: string | null;

  @ManyToOne(
    () => VaccinationSchedule,
    (schedule) => schedule.vaccinationRecords,
    {
      nullable: true,
      onDelete: 'SET NULL',
    },
  )
  @JoinColumn({ name: 'scheduleId' })
  schedule: VaccinationSchedule | null;

  @Column({ type: 'varchar', length: 150 })
  vaccineName: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  targetDisease: string | null;

  /** A calendar DAY ('YYYY-MM-DD'). */
  @Column({ type: 'date' })
  vaccinationDate: string;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  dose!: string | null;

  @Column({
    type: 'enum',
    enum: VaccinationRoute,
    default: VaccinationRoute.OTHER,
  })
  route: VaccinationRoute;

  @Column({ type: 'int' })
  birdsVaccinated: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  batchNumber: string | null;

  @Column({ type: 'date', nullable: true })
  expiryDate: string | null;

  /** Free text: a person's name, or "Dr Otieno". See recordedById for the account that entered it. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  administeredBy: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  // ─── PROVENANCE ───────────────────────────────────────────────────────
  /** The user who entered this record. Null for legacy rows. */
  @Column({ type: 'uuid', nullable: true })
  recordedById: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  clientRequestId: string | null;

  // ─── VOID (soft delete) ───────────────────────────────────────────────
  @Column({ type: 'timestamptz', nullable: true })
  voidedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  voidedById: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  voidReason: string | null;
}
