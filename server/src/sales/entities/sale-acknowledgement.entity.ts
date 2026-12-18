import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { AckMethod, AckStatus } from '../enums/acknowledgement.enums';
import { Buyer } from './buyer.entity';
import { Sale } from './sale.entity';

export interface SaleTermsLine {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
}

/**
 * The terms the buyer agreed to, frozen at the moment the code was sent.
 *
 * Acknowledgements made before the Sales split have no `lines`: they carry
 * the old single-item fields (quantity, unit, unitPrice). New ones fill
 * `lines` and leave those three null. Readers must handle both shapes.
 */
export interface SaleTerms {
  receiptNumber: string;
  category: string;
  description: string;
  entryDate: string;
  quantity: number | null;
  unit: string | null;
  unitPrice: number | null;
  totalAmount: number;
  dueDate: string | null;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  lines?: SaleTermsLine[];
}

/**
 * Evidence that the buyer agreed to a sale. Append-only history: a new request
 * marks the old one REPLACED, nothing is deleted. At most one PENDING and one
 * CONFIRMED row per sale (partial unique indexes).
 *
 * Moved from Finance. Transition: the old revenueEntryId column and its two
 * unique indexes stay in the database (now nullable) until the backfill
 * migration points every existing row at a sale and drops them. Until then,
 * rows that existed before the split have a null saleId.
 */
@Entity('sale_acknowledgements')
@Index('idx_ack_farm_sale', ['farmId', 'saleId'])
@Index('uq_ack_sale_one_confirmed', ['saleId'], {
  unique: true,
  where: `"status" = 'confirmed'`,
})
@Index('uq_ack_sale_one_pending', ['saleId'], {
  unique: true,
  where: `"status" = 'pending'`,
})
export class SaleAcknowledgement extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'uuid' })
  saleId!: string;

  @ManyToOne(() => Sale, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'saleId', foreignKeyConstraintName: 'FK_ack_sale' })
  sale!: Sale;

  @Column({ type: 'uuid' })
  buyerId!: string;

  @ManyToOne(() => Buyer, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'buyerId' })
  buyer!: Buyer;

  @Column({ type: 'enum', enum: AckMethod })
  method!: AckMethod;

  @Column({ type: 'enum', enum: AckStatus })
  status!: AckStatus;

  /** SHA-256 of the one-time code. Cleared once confirmed. Never the code itself. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  codeHash!: string | null;

  /** The number the code was sent to (the buyer's phone at that moment). */
  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneNumber!: string | null;

  @Column({ type: 'int', default: 0 })
  attempts!: number;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  sentAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  confirmedAt!: Date | null;

  /** The farm user who entered the code or made the manual attestation. */
  @Column({ type: 'varchar', nullable: true })
  confirmedBy!: string | null;

  /** Manual attestations: what backs it up (e.g. "signed paper copy in receipt book"). */
  @Column({ type: 'varchar', length: 300, nullable: true })
  note!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  failureReason!: string | null;

  @Column({ type: 'jsonb' })
  terms!: SaleTerms;

  @Column({ type: 'varchar', nullable: true })
  requestedBy!: string | null;
}
