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
  DispatchAuthorizationReason,
  DispatchPurpose,
  DispatchReceiptStatus,
  DispatchStatus,
} from '../enums/dispatch.enums';
import { DispatchAuditLog } from './dispatch-audit-log.entity';
import { DispatchLine } from './dispatch-line.entity';

/**
 * A document recording goods leaving the farm. It is the physical record:
 * what left, for what purpose, who prepared, authorized, released and received
 * it. It holds no money (Sales and Finance do) and no stock figures (Inventory
 * does); releasing it issues stock from Inventory in the same transaction.
 *
 * Never deleted: a dispatch is cancelled before release or voided after.
 */
@Entity('dispatches')
@Check(
  'chk_dispatch_sale_reference',
  `("purpose" = 'SALE') = ("saleId" IS NOT NULL)`,
)
// The database itself refuses a released dispatch that needed authorization and has none.
@Check(
  'chk_dispatch_authorized_before_release',
  `"status" NOT IN ('DISPATCHED', 'VOIDED') OR "authorizationRequired" = false OR "authorizedAt" IS NOT NULL`,
)
@Check(
  'chk_dispatch_status_fields',
  `("status" NOT IN ('DISPATCHED', 'VOIDED') OR "dispatchedAt" IS NOT NULL) AND ("status" <> 'CANCELLED' OR "cancelledAt" IS NOT NULL) AND ("status" <> 'VOIDED' OR "voidedAt" IS NOT NULL)`,
)
@Index('uq_dispatch_farm_number', ['farmId', 'dispatchNumber'], { unique: true })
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

  /** Planned operational date, farm-local YYYY-MM-DD. The actual release time is dispatchedAt. */
  @Column({ type: 'date' })
  dispatchDate!: string;

  @Column({ type: 'enum', enum: DispatchPurpose, enumName: 'dispatch_purpose_enum' })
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

  /** The sale this fulfils. Required for SALE and only allowed for SALE. A plain id: no link to the Sales tables. */
  @Column({ type: 'uuid', nullable: true })
  saleId!: string | null;

  /** The sale's receipt number at the time, kept so lists can show it without asking Sales. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  saleReceiptNumber!: string | null;

  /** Who physically receives the goods. For a sale it defaults to the buyer. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  recipientName!: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  recipientPhone!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  destinationLocation!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  /** User ids of the people involved (the ids of farm members). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  preparedBy!: string | null;

  /**
   * Whether a manager must authorize before release. Worked out by the server
   * (never taken from the client) when the dispatch is prepared, and again at
   * the moment of release against the then-current deliveries of the sale.
   */
  @Column({ type: 'boolean', default: false })
  authorizationRequired!: boolean;

  @Column({
    type: 'enum',
    enum: DispatchAuthorizationReason,
    enumName: 'dispatch_authorization_reason_enum',
    nullable: true,
  })
  authorizationReason!: DispatchAuthorizationReason | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  authorizedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  authorizedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  readyAt!: Date | null;

  /** Set in the same transaction that issues the stock. */
  @Column({ type: 'timestamptz', nullable: true })
  dispatchedAt!: Date | null;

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

  /** Client-generated UUID that makes creation idempotent. */
  @Column({ type: 'uuid', nullable: true })
  clientRequestId!: string | null;

  @OneToMany(() => DispatchLine, (line) => line.dispatch, { cascade: false })
  lines!: DispatchLine[];

  @OneToMany(() => DispatchAuditLog, (log) => log.dispatch, { cascade: false })
  auditLogs!: DispatchAuditLog[];
}
