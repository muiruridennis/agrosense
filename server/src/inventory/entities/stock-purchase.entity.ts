import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { decimalTransformer } from '../utils/decimal.transformer';
import { StockItem } from './stock-item.entity';

/**
 * A purchase is the commercial record (supplier, invoice, price). The physical
 * stock it brings in is a StockLot created in the same transaction.
 * Purchases are never edited; a mistaken one is voided (only if untouched).
 */
@Entity('stock_purchases')
@Index('idx_stock_purchase_farm_date', ['farmId', 'purchaseDate'])
@Index('idx_stock_purchase_item', ['itemId'])
export class StockPurchase extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, (item) => item.purchases, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  /** Farm-local calendar date, YYYY-MM-DD. */
  @Column({ type: 'date' })
  purchaseDate!: string;

  /** Quantity in PURCHASE units (e.g. 10 bags). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantity!: number;

  /** Price per PURCHASE unit, KES (e.g. per bag). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 4,
    transformer: decimalTransformer,
  })
  costPerUnit!: number;

  /** Quantity converted to TRACKING units (e.g. 700 kg). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  baseQuantity!: number;

  /** KES per tracking unit (e.g. per kg). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 4,
    transformer: decimalTransformer,
  })
  costPerBaseUnit!: number;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: decimalTransformer,
  })
  totalCost!: number;

  @Column({ type: 'varchar', length: 150 })
  supplierName!: string;

  @Column({ type: 'varchar', nullable: true })
  supplierPhone!: string | null;

  @Column({ type: 'varchar', nullable: true })
  batchNumber!: string | null;

  @Column({ type: 'date', nullable: true })
  expiryDate!: string | null;

  @Column({ type: 'date', nullable: true })
  deliveryDate!: string | null;

  @Column({ type: 'varchar', nullable: true })
  invoiceNumber!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  qualityCheck!: Record<string, unknown> | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', nullable: true })
  recordedBy!: string | null;

  // ── Payment (what Finance records against the payable) ─────────────────

  /** Credit terms: when the supplier expects payment. Null = no terms given. */
  @Column({ type: 'date', nullable: true })
  dueDate!: string | null;

  /** Paid at purchase time, KES. Null/0 = on credit (nothing paid yet). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  paidAmount!: number | null;

  @Column({ type: 'date', nullable: true })
  paidDate!: string | null;

  /** A Finance PaymentMethod value; validated against that enum on the way in. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  paymentMethod!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  paymentReference!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  voidedAt!: Date | null;

  @Column({ type: 'varchar', nullable: true })
  voidedBy!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  voidReason!: string | null;

  /** Set when Finance acknowledges the payable (and payment) exist. Unset ones are replayed. */
  @Column({ type: 'timestamptz', nullable: true })
  financePostedAt!: Date | null;

  /** Set when Finance acknowledges it has voided the payable of a voided purchase. */
  @Column({ type: 'timestamptz', nullable: true })
  financeReversedAt!: Date | null;
}
