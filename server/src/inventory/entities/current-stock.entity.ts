import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { StockStatus } from '../enums/stock.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { StockItem } from './stock-item.entity';

/**
 * One row per (farm, item). Two roles:
 *  1. Per-item MUTEX: every stock mutation first takes a row lock on this row
 *     (SELECT ... FOR UPDATE), so concurrent writes to the same item serialise.
 *  2. Read model for dashboards.
 *
 * `quantityOnHand` and `lastUpdated` are written only inside stock-mutating
 * transactions. The analytics columns below are refreshed after commit (and by
 * the daily sweep) and never touch `quantityOnHand`.
 */
@Entity('current_stocks')
@Index('idx_current_stock_farm_item', ['farmId', 'itemId'], { unique: true })
export class CurrentStock extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, (item) => item.currentStock, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  /** Tracking units. Equals SUM(lot.quantityRemaining). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    default: 0,
    transformer: decimalTransformer,
  })
  quantityOnHand!: number;

  /** KES value of stock on hand (sum of remaining lot quantity x lot cost). */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  stockValue!: number;

  @Column({ type: 'timestamptz' })
  lastUpdated!: Date;

  @Column({ type: 'enum', enum: StockStatus, default: StockStatus.UNKNOWN })
  status!: StockStatus;

  // ── Analytics (refreshed after commit and by the daily sweep) ─────────────

  @Column({ type: 'float', nullable: true })
  daysSupply!: number | null;

  @Column({ type: 'date', nullable: true })
  estimatedRunoutDate!: string | null;

  /** Earliest expiry among lots that still have stock (may already be past). */
  @Column({ type: 'date', nullable: true })
  nearestExpiryDate!: string | null;

  @Column({ type: 'varchar', nullable: true })
  nearestExpiryBatchNumber!: string | null;

  /** Average daily use over the last 7 days (divided by item age if newer). */
  @Column({ type: 'float', nullable: true })
  avgDailyConsumption!: number | null;

  @Column({ type: 'float', nullable: true })
  avgDailyConsumption30Days!: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  analyticsUpdatedAt!: Date | null;
}
