import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { StockAdjustmentReason } from '../enums/stock.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { StockItem } from './stock-item.entity';
import { LotAllocation } from './stock-lot.entity';

/**
 * Manual stock correction. Only managers/owners can record these.
 *  - Spoilage/loss/theft/expired/damaged/other: always a DECREASE.
 *  - Recount: client sends the counted quantity; the signed change is derived.
 */
@Entity('stock_adjustments')
@Index('idx_stock_adjustment_farm_date', ['farmId', 'adjustmentDate'])
@Index('idx_stock_adjustment_item', ['itemId'])
export class StockAdjustment extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, (item) => item.adjustments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  /** Farm-local calendar date, YYYY-MM-DD. */
  @Column({ type: 'date' })
  adjustmentDate!: string;

  /** Signed, tracking units. Negative = stock removed. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantityChange!: number;

  /** The physical count entered, for RECOUNT adjustments. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  countedQuantity!: number | null;

  @Column({ type: 'enum', enum: StockAdjustmentReason })
  reason!: StockAdjustmentReason;

  @Column({ type: 'text' })
  description!: string;

  /** Absolute KES value of the change (loss for decreases, surplus value for increases). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  totalCost!: number;

  @Column({ type: 'jsonb', nullable: true })
  allocations!: LotAllocation[] | null;

  @Column({ type: 'varchar', nullable: true })
  recordedBy!: string | null;

  /** Set by Finance (via acknowledgeFinance) once the write-off cost entry exists. */
  @Column({ type: 'timestamptz', nullable: true })
  financePostedAt!: Date | null;
}
