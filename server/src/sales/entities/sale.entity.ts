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
  PaymentTerms,
  SaleCategory,
  SalePaymentMethod,
  SaleStatus,
} from '../enums/sale.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { Buyer } from './buyer.entity';
import { SaleLine } from './sale-line.entity';

/**
 * The "paid now" part of a new sale. Held on the sale only until Finance
 * confirms it has posted the sale, because the replay sweep rebuilds the
 * SaleChanged event from the database and must not lose it. Finance records
 * the payment with clientRequestId = sale id, so a replay cannot pay twice.
 */
export interface PendingPayment {
  method: SalePaymentMethod;
  amount: number;
  paidDate: string; // YYYY-MM-DD
  reference: string | null;
}

/**
 * The commercial record of a sale: who bought, what, at what price, on what
 * terms. It holds no money (Finance does), no stock and no deliveries
 * (Dispatch does).
 *
 * One sale has one category and many lines. Mixed baskets are two sales, so
 * one sale = one Finance revenue entry = one payment target.
 *
 * Rules: never deleted, only voided. Every change bumps `revision`; Finance
 * ignores events older than the revision it already applied.
 */
@Entity('sales')
@Index('idx_sale_farm_date', ['farmId', 'saleDate'])
@Index('idx_sale_farm_buyer', ['farmId', 'buyerId'])
@Index('uq_sale_farm_receipt', ['farmId', 'receiptNumber'], {
  unique: true,
  where: '"receiptNumber" IS NOT NULL',
})
@Index('uq_sale_client_request', ['farmId', 'clientRequestId'], {
  unique: true,
  where: '"clientRequestId" IS NOT NULL',
})
// Rows Finance has not yet caught up with: what the replay sweep scans.
@Index('idx_sale_unposted', ['farmId'], {
  where: '"financePostedRevision" < "revision"',
})
@Check('chk_sale_total', '"totalAmount" > 0')
@Check('chk_sale_due_date', '"dueDate" IS NULL OR "dueDate" >= "saleDate"')
@Check(
  'chk_sale_credit_terms',
  `"terms" = 'cash' OR ("buyerId" IS NOT NULL AND "dueDate" IS NOT NULL)`,
)
export class Sale extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId', foreignKeyConstraintName: 'FK_sales_farm' })
  farm!: Farm;

  /** Optional for a fully paid walk-in sale; required for credit (CHECKed). */
  @Column({ type: 'uuid', nullable: true })
  buyerId!: string | null;

  @ManyToOne(() => Buyer, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'buyerId', foreignKeyConstraintName: 'FK_sales_buyer' })
  buyer!: Buyer | null;

  /**
   * Assigned when the sale is created (R-00001...), not when a receipt is
   * first printed. A number typed in from a paper receipt book is kept as is.
   * Unique per farm, so a manual number that collides is rejected.
   */
  @Column({ type: 'varchar', length: 100, nullable: true })
  receiptNumber!: string | null;

  /** Farm-local calendar date (YYYY-MM-DD). */
  @Column({ type: 'date' })
  saleDate!: string;

  @Column({ type: 'enum', enum: SaleCategory, enumName: 'sale_category_enum' })
  category!: SaleCategory;

  @Column({
    type: 'enum',
    enum: PaymentTerms,
    enumName: 'sale_payment_terms_enum',
  })
  terms!: PaymentTerms;

  @Column({ type: 'date', nullable: true })
  dueDate!: string | null;

  @Column({
    type: 'enum',
    enum: SaleStatus,
    enumName: 'sale_status_enum',
    default: SaleStatus.CONFIRMED,
  })
  status!: SaleStatus;

  /** Always computed by the server as the sum of line totals. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: decimalTransformer,
  })
  totalAmount!: number;

  /** Starts at 1, +1 on every change (including void). */
  @Column({ type: 'int', default: 1 })
  revision!: number;

  /** Highest revision Finance has confirmed posting. 0 = not posted yet. */
  @Column({ type: 'int', default: 0 })
  financePostedRevision!: number;

  @Column({ type: 'jsonb', nullable: true })
  pendingPayment!: PendingPayment | null;

  @OneToMany(() => SaleLine, (line) => line.sale)
  lines!: SaleLine[];

  /** Client-generated id so a retried request cannot create a duplicate. */
  @Column({ type: 'uuid', nullable: true })
  clientRequestId!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', nullable: true })
  recordedBy!: string | null;

  @Column({ type: 'varchar', nullable: true })
  updatedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  voidedAt!: Date | null;

  @Column({ type: 'varchar', nullable: true })
  voidedBy!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  voidReason!: string | null;
}
