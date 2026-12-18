import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';

/** Append-only history of sale and buyer changes, written in the same transaction as the change. */
@Entity('sales_audit_logs')
@Index('idx_sales_audit_farm_created', ['farmId', 'createdAt'])
@Index('idx_sales_audit_entity', ['entityType', 'entityId'])
export class SalesAuditLog extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  /** Null when the system acted. */
  @Column({ type: 'varchar', nullable: true })
  actorId!: string | null;

  @Column({ type: 'varchar', length: 40 })
  action!: string;

  @Column({ type: 'varchar', length: 40 })
  entityType!: string;

  @Column({ type: 'uuid', nullable: true })
  entityId!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  before!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  after!: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  reason!: string | null;
}
