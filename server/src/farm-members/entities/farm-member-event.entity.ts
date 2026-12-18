// farm-members/entities/farm-member-event.entity.ts

import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';

export enum MemberAuditAction {
  MEMBER_ADDED = 'member.added',
  MEMBER_REACTIVATED = 'member.reactivated',
  ROLE_CHANGED = 'member.role_changed',
  NOTES_CHANGED = 'member.notes_changed',
  MEMBER_REMOVED = 'member.removed',
  LOGIN_CODE_ISSUED = 'login_code.issued',
  OWNERSHIP_OFFERED = 'ownership.offered',
  OWNERSHIP_ACCEPTED = 'ownership.accepted',
  OWNERSHIP_DECLINED = 'ownership.declined',
  OWNERSHIP_CANCELLED = 'ownership.cancelled',
}

/**
 * Append-only history of membership changes, written in the same transaction
 * as the change. Never stores login codes or passwords.
 */
@Entity('farm_member_events')
@Index('idx_member_events_farm_created', ['farmId', 'createdAt'])
@Index('idx_member_events_target', ['targetUserId'])
export class FarmMemberEvent extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  /** Null when the system acted. */
  @Column({ type: 'uuid', nullable: true })
  actorUserId!: string | null;

  @Column({ type: 'uuid', nullable: true })
  targetUserId!: string | null;

  @Column({ type: 'uuid', nullable: true })
  memberId!: string | null;

  @Column({ type: 'varchar', length: 40 })
  action!: MemberAuditAction;

  @Column({ type: 'jsonb', nullable: true })
  before!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  after!: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  reason!: string | null;
}