import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { Flock } from '../../flock/entities/flock.entity';
import {
  AlertRuleKey,
  AlertSeverity,
  AlertStatus,
} from '../enums/health.enums';
import type { AlertExplanation } from '../rules/health-messages';

/**
 * One OPEN alert per (flock, rule, shadow-partition). The partial unique
 * index is the real dedupe guarantee — application checks alone would lose
 * a race between two concurrent evaluations.
 *
 * `evidence` is the IMMUTABLE snapshot taken when the alert opened. It is
 * never rewritten, so "why did this fire?" always has one honest answer.
 * Later sightings only touch `lastEvidence`, `lastSeenOn`, `occurrences`.
 */
@Entity('health_alerts')
@Index('IDX_health_alert_farm_status', ['farmId', 'status'])
@Index(
  'UQ_health_alert_open_per_rule',
  ['flockId', 'ruleKey', 'isShadow'],
  {
    unique: true,
    where: `"status" IN ('active','acknowledged')`,
  },
)
export class HealthAlert extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'uuid' })
  flockId!: string;

  @ManyToOne(() => Flock, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'flockId' })
  flock!: Flock;

  @Column({ type: 'enum', enum: AlertRuleKey })
  ruleKey!: AlertRuleKey;

  @Column({ type: 'int' })
  ruleVersion!: number;

  @Column({ type: 'enum', enum: AlertSeverity })
  severity!: AlertSeverity;

  @Column({
    type: 'enum',
    enum: AlertStatus,
    default: AlertStatus.ACTIVE,
  })
  status!: AlertStatus;

  /** Shadow alerts are stored for validation but never shown to farmers or
   *  notified. See HEALTH_ALERTS_MODE. */
  @Column({ type: 'boolean', default: false })
  isShadow!: boolean;

  @Column({ type: 'date' })
  firstSeenOn!: string;

  @Column({ type: 'date' })
  lastSeenOn!: string;

  @Column({ type: 'int', default: 1 })
  occurrences!: number;

  @Column({ type: 'varchar', length: 150 })
  title!: string;

  @Column({ type: 'text' })
  summary!: string;

  @Column({ type: 'jsonb' })
  evidence!: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true })
  lastEvidence!: Record<string, unknown> | null;

  @Column({ type: 'jsonb' })
  explanation!: AlertExplanation;

  @Column({ type: 'timestamptz', nullable: true })
  acknowledgedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  acknowledgedById!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;

  /** 'auto_cleared' when the condition stopped appearing. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  resolutionType!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  dismissedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  dismissedById!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  dismissReason!: string | null;

  @Column({ type: 'uuid', nullable: true })
  incidentId!: string | null;
}