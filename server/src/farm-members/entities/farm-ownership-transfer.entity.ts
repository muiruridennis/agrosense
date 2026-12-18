// farm-members/entities/farm-ownership-transfer.entity.ts

import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';

export enum OwnershipTransferStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}

/**
 * A two-step ownership transfer: the owner OFFERS, the recipient ACCEPTS.
 * Nothing changes until acceptance. One open offer per farm.
 */
@Entity('farm_ownership_transfers')
@Index('uq_ownership_one_pending_per_farm', ['farmId'], {
  unique: true,
  where: `"status" = 'pending'`,
})
@Index('idx_ownership_to_user', ['toUserId', 'status'])
export class FarmOwnershipTransfer extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'uuid' })
  fromUserId!: string;

  @Column({ type: 'uuid' })
  toUserId!: string;

  @Column({
    type: 'enum',
    enum: OwnershipTransferStatus,
    default: OwnershipTransferStatus.PENDING,
  })
  status!: OwnershipTransferStatus;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  respondedAt!: Date | null;
}