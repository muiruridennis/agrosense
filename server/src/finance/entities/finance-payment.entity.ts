import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { PaymentDirection, PaymentMethod } from '../enums/finance.enums';
import { decimalTransformer } from '../utils/finance.utils';
import { CostEntry } from './cost-entry.entity';
import { RevenueEntry } from './revenue-entry.entity';

/**
 * Money actually moving. Partial payments are just several rows against one
 * entry. Cash reports use paidDate, so cash is never confused with profit.
 */
@Entity('finance_payments')
@Index('idx_payment_farm_date', ['farmId', 'paidDate'])
@Index('idx_payment_cost', ['costEntryId'])
@Index('idx_payment_revenue', ['revenueEntryId'])
@Index('uq_payment_reference', ['farmId', 'reference'], {
  unique: true,
  where: '"reference" IS NOT NULL AND "voidedAt" IS NULL',
})
@Index('uq_payment_client_request', ['farmId', 'clientRequestId'], {
  unique: true,
  where: '"clientRequestId" IS NOT NULL',
})
@Check('chk_payment_one_target', '("costEntryId" IS NOT NULL) <> ("revenueEntryId" IS NOT NULL)')
@Check('chk_payment_amount', '"amount" > 0')
export class FinancePayment extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'enum', enum: PaymentDirection })
  direction!: PaymentDirection;

  @Column({ type: 'uuid', nullable: true })
  costEntryId!: string | null;

  @ManyToOne(() => CostEntry, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'costEntryId' })
  costEntry!: CostEntry | null;

  @Column({ type: 'uuid', nullable: true })
  revenueEntryId!: string | null;

  @ManyToOne(() => RevenueEntry, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'revenueEntryId' })
  revenueEntry!: RevenueEntry | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, transformer: decimalTransformer })
  amount!: number;

  @Column({ type: 'date' })
  paidDate!: string;

  @Column({ type: 'enum', enum: PaymentMethod })
  method!: PaymentMethod;

  /** M-Pesa code, bank reference, receipt no. Unique per farm while active. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  reference!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'uuid', nullable: true })
  clientRequestId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  recordedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  voidedAt!: Date | null;

  @Column({ type: 'varchar', nullable: true })
  voidedBy!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  voidReason!: string | null;
}