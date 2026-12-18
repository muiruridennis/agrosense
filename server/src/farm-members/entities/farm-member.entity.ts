// farm-members/entities/farm-member.entity.ts

import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Farm } from '../../farms/entities/farm.entity';

export enum FarmMemberRole {
  OWNER = 'owner',
  MANAGER = 'manager',
  WORKER = 'worker',
}

@Entity('farm_members')
@Unique(['userId', 'farmId'])
@Index('idx_farm_members_farm', ['farmId'])
@Index('idx_farm_members_user', ['userId'])
// The database, not just the service, guarantees a farm never has two active
// owners. (Transfers therefore demote the old owner BEFORE promoting the new one.)
@Index('uq_farm_one_active_owner', ['farmId'], {
  unique: true,
  where: `"role" = 'owner' AND "removedAt" IS NULL`,
})
export class FarmMember extends BaseEntity {
  @Column({ type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({
    type: 'enum',
    enum: FarmMemberRole,
    default: FarmMemberRole.WORKER,
  })
  role!: FarmMemberRole;

  /**
   * Removed members are soft-deleted. `removedAt === null` means active.
   * Do NOT add a separate `isActive` column: it would have to stay in sync
   * with this one and would eventually drift.
   */
  @Column({ type: 'timestamptz', nullable: true })
  removedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  removedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  joinedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy!: string | null;

  @Column({ type: 'uuid', nullable: true })
  updatedBy!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  /** Derived, never stored. Only meaningful when `removedAt` was loaded. */
  get isActive(): boolean {
    return this.removedAt === null || this.removedAt === undefined;
  }
}