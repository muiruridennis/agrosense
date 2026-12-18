// insight/entities/insight-actions.entity.ts

import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { InsightSeverity, InsightStatus } from '../insight.types';

/**
 * A user's response to an insight. One row per (farm, fingerprint); the
 * latest action overwrites the previous one.
 *
 * An action is NOT permanent: see insight-action.policy.ts. It expires,
 * and it is ignored if the insight has since escalated in severity.
 */
@Entity('insight_actions')
@Unique(['farmId', 'fingerprint'])
@Index('idx_insight_actions_farm', ['farmId'])
export class InsightAction extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'uuid', nullable: true })
  flockId!: string | null;

  @Column({ type: 'varchar', length: 64 })
  fingerprint!: string;

  @Column({
    type: 'enum',
    enum: InsightStatus,
    default: InsightStatus.ACKNOWLEDGED,
  })
  status!: InsightStatus;

  /** Severity of the insight at the moment the user acted on it. */
  @Column({
    type: 'varchar',
    length: 16,
    default: InsightSeverity.CRITICAL,
  })
  severityAtAction!: InsightSeverity;

  @Column({ type: 'uuid' })
  actedById!: string;

  /** Denormalised so the API can show who acted without a user join. */
  @Column({ type: 'varchar', length: 255, nullable: true })
  actedByName!: string | null;

  @Column({ type: 'text', nullable: true })
  note!: string | null;

  @Column({ type: 'timestamptz' })
  actedAt!: Date;
}