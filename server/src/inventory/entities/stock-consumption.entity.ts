import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { StockConsumptionSource } from '../enums/stock.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { StockItem } from './stock-item.entity';
import { LotAllocation } from './stock-lot.entity';

/**
 * Immutable record of stock used. Mistakes are voided (stock is restored to the
 * exact lots it came from), never edited or deleted.
 *
 * Poultry daily records / health events / vaccinations should call
 * InventoryService.syncConsumptionForSource(), which is idempotent per
 * (item, sourceType, sourceId) and replaces the previous deduction on edit.
 */
@Entity('stock_consumptions')
@Index('idx_stock_consumption_farm_date', ['farmId', 'consumptionDate'])
@Index('idx_stock_consumption_item', ['itemId'])
@Index('idx_stock_consumption_flock', ['farmId', 'flockId'])
@Index(
  'uq_stock_consumption_active_source',
  ['itemId', 'sourceType', 'sourceId'],
  {
    unique: true,
    where: '"voidedAt" IS NULL AND "sourceId" IS NOT NULL',
  },
)
export class StockConsumption extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, (item) => item.consumptions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  /** Farm-local calendar date, YYYY-MM-DD. */
  @Column({ type: 'date' })
  consumptionDate!: string;

  /** Tracking units (e.g. kg). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantity!: number;

  /** KES value of the lots consumed. This is the amount expensed to Finance. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  totalCost!: number;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  allocations!: LotAllocation[];

  /** Flock the stock was used on (no FK: flock records may be hard-deleted). */
  @Column({ type: 'uuid', nullable: true })
  flockId!: string | null;

  @Column({
    type: 'enum',
    enum: StockConsumptionSource,
    default: StockConsumptionSource.MANUAL,
  })
  sourceType!: StockConsumptionSource;

  @Column({ type: 'uuid', nullable: true })
  sourceId!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  consumptionReason!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', nullable: true })
  recordedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  voidedAt!: Date | null;

  @Column({ type: 'varchar', nullable: true })
  voidedBy!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  voidReason!: string | null;

  /** Set by Finance (via acknowledgeFinance) once the cost entry exists. */
  @Column({ type: 'timestamptz', nullable: true })
  financePostedAt!: Date | null;

  /** Set by Finance once a cost entry for a since-voided consumption is reversed. */
  @Column({ type: 'timestamptz', nullable: true })
  financeReversedAt!: Date | null;
}
