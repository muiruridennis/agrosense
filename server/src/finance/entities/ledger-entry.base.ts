import { Column, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { decimalTransformer } from '../utils/finance.utils';
import { EntrySource, FinanceUnit } from '../enums/finance.enums';

/**
 * Columns shared by costs and revenue. Costs and sales behave identically
 * (an amount, a date, a counterparty, payments against it), so the service is
 * written once against this shape.
 *
 * Money rules: numeric(14,2) KES. Dates are farm-local calendar dates
 * (YYYY-MM-DD strings). Entries are never deleted: a mistake is voided.
 */
export abstract class LedgerEntryBase extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'varchar', length: 150 })
  description!: string;

  /** Date incurred (costs) or sold (revenue). */
  @Column({ type: 'date' })
  entryDate!: string;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  quantity!: number | null;

  @Column({ type: 'enum', enum: FinanceUnit, nullable: true })
  unit!: FinanceUnit | null;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 4,
    nullable: true,
    transformer: decimalTransformer,
  })
  unitPrice!: number | null;

  /** Always computed or validated by the server, never trusted from a client total. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: decimalTransformer,
  })
  totalAmount!: number;

  /** Sum of non-voided payments. Maintained under a row lock; CHECKed 0..totalAmount. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  amountPaid!: number;

  /** When payment is due (credit). Null means due on the entry date. */
  @Column({ type: 'date', nullable: true })
  dueDate!: string | null;

  @Column({ type: 'uuid', nullable: true })
  relatedFlockId!: string | null;

  /** Supplier (costs) or buyer (revenue). */
  @Column({ type: 'varchar', length: 150, nullable: true })
  counterparty!: string | null;

  /** Invoice number (costs) or receipt number (revenue). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  documentNumber!: string | null;

  @Column({ type: 'enum', enum: EntrySource, default: EntrySource.MANUAL })
  sourceType!: EntrySource;

  /** Id of the operational record this entry mirrors (unique per source). */
  @Column({ type: 'uuid', nullable: true })
  sourceId!: string | null;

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
