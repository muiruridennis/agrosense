import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { StockLotSource } from '../enums/stock.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { StockItem } from './stock-item.entity';
import { StockPurchase } from './stock-purchase.entity';

/** How much of one lot a consumption/adjustment took, and at what cost. */
export interface LotAllocation {
  lotId: string;
  batchNumber: string | null;
  expiryDate: string | null;
  quantity: number; // tracking units
  costPerBaseUnit: number;
}

/**
 * A lot is a physical batch of stock. Consumption is allocated across lots
 * earliest-expiry-first (then oldest-first), so:
 *  - cost is exact per batch (no averaging)
 *  - vaccine/medication batch + expiry are traceable
 *  - expired batches are never silently consumed
 *
 * Invariant: CurrentStock.quantityOnHand == SUM(quantityRemaining) for the item.
 */
@Entity('stock_lots')
@Index('idx_stock_lot_farm_item_remaining', [
  'farmId',
  'itemId',
  'quantityRemaining',
])
@Index('idx_stock_lot_farm_expiry', ['farmId', 'expiryDate'])
@Index('idx_stock_lot_purchase', ['purchaseId'])
export class StockLot extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, (item) => item.lots, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  @Column({ type: 'enum', enum: StockLotSource })
  sourceType!: StockLotSource;

  @Column({ type: 'uuid', nullable: true })
  purchaseId!: string | null;

  @ManyToOne(() => StockPurchase, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'purchaseId' })
  purchase!: StockPurchase | null;

  @Column({ type: 'varchar', nullable: true })
  batchNumber!: string | null;

  @Column({ type: 'date', nullable: true })
  expiryDate!: string | null;

  @Column({ type: 'date' })
  receivedDate!: string;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantityReceived!: number;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantityRemaining!: number;

  /** KES per tracking unit. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 4,
    transformer: decimalTransformer,
  })
  costPerBaseUnit!: number;
}
