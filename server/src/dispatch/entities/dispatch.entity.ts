import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import {
  DispatchPurpose,
  DispatchReceiptStatus,
  DispatchStatus,
} from '../enums/dispatch.enums';
import { DispatchLine } from './dispatch-line.entity';
import { DispatchAuditLog } from './dispatch-audit-log.entity';

@Entity('dispatches')
@Check(
  'chk_dispatch_sale_reference',
  `"purpose" <> 'SALE' OR "saleId" IS NOT NULL`,
)
@Index('uq_dispatch_farm_number', ['farmId', 'dispatchNumber'], {
  unique: true,
})
@Index('uq_dispatch_farm_request', ['farmId', 'clientRequestId'], {
  unique: true,
  where: '"clientRequestId" IS NOT NULL',
})
@Index('idx_dispatch_farm_date', ['farmId', 'dispatchDate'])
@Index('idx_dispatch_farm_status', ['farmId', 'status'])
@Index('idx_dispatch_farm_sale', ['farmId', 'saleId'])
export class Dispatch extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'varchar', length: 30 })
  dispatchNumber!: string;

  /** Farm-local operational date, YYYY-MM-DD. */
  @Column({ type: 'date' })
  dispatchDate!: string;

  @Column({
    type: 'enum',
    enum: DispatchPurpose,
    enumName: 'dispatch_purpose_enum',
  })
  purpose!: DispatchPurpose;

  @Column({
    type: 'enum',
    enum: DispatchStatus,
    enumName: 'dispatch_status_enum',
    default: DispatchStatus.DRAFT,
  })
  status!: DispatchStatus;

  @Column({
    type: 'enum',
    enum: DispatchReceiptStatus,
    enumName: 'dispatch_receipt_status_enum',
    nullable: true,
  })
  receiptStatus!: DispatchReceiptStatus | null;

  /** External Sales reference. No cross-module database relationship. */
  @Column({ type: 'uuid', nullable: true })
  saleId!: string | null;

  /** External Sales reference. */
  @Column({ type: 'uuid', nullable: true })
  buyerId!: string | null;

  /** Person physically receiving the goods; may differ from the buyer. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  recipientName!: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  recipientPhone!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  destinationLocation!: string | null;

  /** External Farms reference, used for farm-to-farm transfers. */
  @Column({ type: 'uuid', nullable: true })
  destinationFarmId!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  /** Employee who prepared the dispatch. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  preparedBy!: string | null;

  /** Employee who authorized the dispatch, where required. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  authorizedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  authorizedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  readyAt!: Date | null;

  /** Set only after the stock issue and dispatch transition succeed. */
  @Column({ type: 'timestamptz', nullable: true })
  dispatchedAt!: Date | null;

  /** Employee who physically released the goods. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  dispatchedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  receivedAt!: Date | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  receivedByName!: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  receivedByPhone!: string | null;

  @Column({ type: 'text', nullable: true })
  receiptNotes!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  cancelledAt!: Date | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  cancelledBy!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  cancellationReason!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  voidedAt!: Date | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  voidedBy!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  voidReason!: string | null;

  /** Client-generated UUID used to make creation idempotent. */
  @Column({ type: 'uuid', nullable: true })
  clientRequestId!: string | null;

  @OneToMany(() => DispatchLine, (line) => line.dispatch, {
    cascade: false,
  })
  lines!: DispatchLine[];

  @OneToMany(() => DispatchAuditLog, (log) => log.dispatch, {
    cascade: false,
  })
  auditLogs!: DispatchAuditLog[];
}
