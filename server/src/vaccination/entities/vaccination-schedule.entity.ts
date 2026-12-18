import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';

import { Flock } from '../../flock/entities/flock.entity';
import { VaccinationStatus } from '../enums/vaccination-status.enum';
import { BaseEntity } from '../../common/entities/base.entity';
import { VaccinationRecord } from './vaccination-record.entity';

/**
 * A planned (or auto-created) vaccination of one flock.
 *
 * `scheduledDate` is a calendar DAY. Postgres `date` comes back from TypeORM
 * as a 'YYYY-MM-DD' string, so it is typed as one here — comparing it to a
 * Date object (as the old guards did) is always false.
 */
@Entity('vaccination_schedules')
// Sweeps scan "pending and due"; lists scan "this flock, by date". Foreign
// keys are NOT indexed automatically in Postgres.
@Index('IDX_vac_schedule_status_date', ['status', 'scheduledDate'])
@Index('IDX_vac_schedule_flock_date', ['flockId', 'scheduledDate'])
// The same vaccine cannot be PENDING twice for one flock on one day. This is
// the real duplicate guard — an application check loses races.
@Index(
  'UQ_vac_schedule_pending_per_vaccine_day',
  ['flockId', 'vaccineKey', 'scheduledDate'],
  { unique: true, where: `"status" = 'pending'` },
)
export class VaccinationSchedule extends BaseEntity {
  @Column({ type: 'uuid' })
  flockId: string;

  @ManyToOne(() => Flock, (flock) => flock.vaccinationSchedules, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'flockId' })
  flock: Flock;

  @Column({ type: 'varchar', length: 150 })
  vaccineName: string;

  /** normalizeVaccineName(vaccineName). Set by the service; never edited directly. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  vaccineKey: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  targetDisease: string | null;

  @Column({ type: 'date' })
  scheduledDate: string;

  @Column({ type: 'int', nullable: true })
  recommendedAgeWeeks: number | null;

  @Column({
    type: 'enum',
    enum: VaccinationStatus,
    default: VaccinationStatus.PENDING,
  })
  status: VaccinationStatus;

  @Column({ type: 'int' })
  targetBirds: number;

  /** A CACHE of the sum of non-voided linked records. The records are the truth. */
  @Column({ type: 'int', default: 0 })
  vaccinatedBirds: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  // ─── PROVENANCE ───────────────────────────────────────────────────────
  /** Who planned it. Null for legacy rows. */
  @Column({ type: 'uuid', nullable: true })
  createdById: string | null;

  /** True when created automatically from a record nobody had planned. */
  @Column({ type: 'boolean', default: false })
  autoCreated: boolean;

  // ─── MISSED / LATE ────────────────────────────────────────────────────
  /** When it was marked missed. Kept even if it is later completed late. */
  @Column({ type: 'timestamptz', nullable: true })
  missedAt: Date | null;

  /** Who marked it missed. Null = the nightly sweep. */
  @Column({ type: 'uuid', nullable: true })
  missedById: string | null;

  /** Set when a MISSED schedule was reopened (late record or reschedule). Restarts the grace period. */
  @Column({ type: 'timestamptz', nullable: true })
  reopenedAt: Date | null;

  /** Completed after having been missed — compliance can tell "on time" from "late". */
  @Column({ type: 'boolean', default: false })
  completedLate: boolean;

  // ─── CANCELLATION ─────────────────────────────────────────────────────
  @Column({ type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;

  /** Who cancelled it. Null = system (e.g. the flock was closed). */
  @Column({ type: 'uuid', nullable: true })
  cancelledById: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  cancelReason: string | null;

  @OneToMany(() => VaccinationRecord, (record) => record.schedule)
  vaccinationRecords: VaccinationRecord[];

  /**
   * Against the FROZEN targetBirds snapshot. Not the authoritative answer —
   * `status` is (it judges against the birds currently alive). Kept for
   * compatibility; prefer status.
   */
  get isFullyVaccinated(): boolean {
    return this.vaccinatedBirds >= this.targetBirds;
  }
}