import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { DispatchAuditAction } from '../enums/dispatch.enums';
import { Dispatch } from './dispatch.entity';

@Entity('dispatch_audit_logs')
@Index('idx_dispatch_audit_history', ['dispatchId', 'createdAt'])
@Index('idx_dispatch_audit_farm_history', ['farmId', 'createdAt'])
export class DispatchAuditLog extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  dispatchId!: string;

  @ManyToOne(() => Dispatch, (dispatch) => dispatch.auditLogs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'dispatchId' })
  dispatch!: Dispatch;

  @Column({
    type: 'enum',
    enum: DispatchAuditAction,
    enumName: 'dispatch_audit_action_enum',
  })
  action!: DispatchAuditAction;

  /** Employee or system actor responsible for the action. */
  @Column({ type: 'varchar', length: 100 })
  actorId!: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  reason!: string | null;

  /** Before/after values for changes made to the dispatch. */
  @Column({ type: 'jsonb', nullable: true })
  changes!: Record<string, unknown> | null;

  /** Additional contextual information, not the source of business truth. */
  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}
