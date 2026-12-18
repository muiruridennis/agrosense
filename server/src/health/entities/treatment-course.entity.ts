import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { Flock } from '../../flock/entities/flock.entity';
import {
  PrescriberType,
  TreatmentRoute,
  TreatmentStatus,
} from '../enums/health.enums';
import { HealthIncident } from './health-incident.entity';

export interface WithdrawalChange {
  at: string;
  byId: string;
  from: {
    egg: string | null;
    meat: string | null;
  };
  to: {
    egg: string | null;
    meat: string | null;
  };
  note: string;
}

/**
 * RECORD-ONLY. AgroSense never suggests a product, dose or duration: every
 * treatment field is "as entered" by the farmer from a vet's instruction or
 * the product label. Withdrawal dates are likewise entered, never derived.
 *
 * Withdrawal must be an EXPLICIT decision at creation (see the service):
 * dates given | withdrawalUnknown = true | noWithdrawalPeriod = true.
 * "Forgot to fill it in" is not a state this table allows.
 */
@Entity('treatment_courses')
@Index('IDX_treatment_farm_flock', ['farmId', 'flockId'])
export class TreatmentCourse extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'uuid' })
  flockId!: string;

  @ManyToOne(() => Flock, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'flockId' })
  flock!: Flock;

  @Column({ type: 'uuid', nullable: true })
  incidentId!: string | null;

  @ManyToOne(() => HealthIncident, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'incidentId' })
  incident!: HealthIncident | null;

  @Column({
    type: 'enum',
    enum: TreatmentStatus,
    default: TreatmentStatus.ACTIVE,
  })
  status!: TreatmentStatus;

  @Column({ type: 'varchar', length: 150 })
  productName!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  activeIngredient!: string | null;

  /** Free text exactly as instructed, e.g. "1 g per litre for 5 days". */
  @Column({ type: 'varchar', length: 200, nullable: true })
  dose!: string | null;

  @Column({ type: 'enum', enum: TreatmentRoute })
  route!: TreatmentRoute;

  @Column({ type: 'date' })
  startDate!: string;

  @Column({ type: 'date', nullable: true })
  endDate!: string | null;

  @Column({ type: 'int', nullable: true })
  birdsTreated!: number | null;

  // ─── WHO DECIDED ───────────────────────────────────────────────────────

  @Column({ type: 'enum', enum: PrescriberType })
  prescriberType!: PrescriberType;

  @Column({ type: 'varchar', length: 150, nullable: true })
  prescriberName!: string | null;

  /** True only for a named veterinarian or paraprofessional. */
  @Column({ type: 'boolean', default: false })
  isVerified!: boolean;

  // ─── WITHDRAWAL ────────────────────────────────────────────────────────

  @Column({ type: 'date', nullable: true })
  eggWithdrawalEndsOn!: string | null;

  @Column({ type: 'date', nullable: true })
  meatWithdrawalEndsOn!: string | null;

  @Column({ type: 'boolean', default: false })
  withdrawalUnknown!: boolean;

  @Column({ type: 'boolean', default: false })
  noWithdrawalPeriod!: boolean;

  @Column({ type: 'varchar', length: 200, nullable: true })
  withdrawalSource!: string | null;

  @Column({ type: 'jsonb', default: () => `'[]'` })
  withdrawalChanges!: WithdrawalChange[];

  // ─── INVENTORY LINK (seam — wired later through TreatmentInventoryPort) ─

  @Column({ type: 'uuid', nullable: true })
  inventoryItemId!: string | null;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
  })
  quantityUsed!: number | null;

  @Column({ type: 'text', nullable: true })
  outcome!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  stoppedReason!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'uuid' })
  recordedById!: string;
}
