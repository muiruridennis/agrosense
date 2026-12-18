import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { StockCategory, StockUnit } from '../enums/stock.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { StockPurchase } from './stock-purchase.entity';
import { StockLot } from './stock-lot.entity';
import { StockConsumption } from './stock-consumption.entity';
import { StockAdjustment } from './stock-adjustment.entity';
import { CurrentStock } from './current-stock.entity';

@Entity('stock_items')
@Index('idx_stock_item_farm_category', ['farmId', 'category'])
@Index('uq_stock_item_farm_name_active', ['farmId', 'name'], {
  unique: true,
  where: '"isActive" = true',
})
export class StockItem extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'enum', enum: StockCategory })
  category!: StockCategory;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  description!: string | null;

  /** Tracking unit: stock, consumption and thresholds are all in this unit. */
  @Column({ type: 'enum', enum: StockUnit })
  unit!: StockUnit;

  /** Unit the item is bought in (e.g. BAG). Null = bought in the tracking unit. */
  @Column({ type: 'enum', enum: StockUnit, nullable: true })
  purchaseUnit!: StockUnit | null;

  /** Tracking units per purchase unit (e.g. 70 kg per bag). 1 if same unit. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    default: 1,
    transformer: decimalTransformer,
  })
  unitsPerPurchaseUnit!: number;

  /** Reorder point, in tracking units. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    default: 0,
    transformer: decimalTransformer,
  })
  minStockLevel!: number;

  /** Target days of supply to hold. */
  @Column({
    type: 'numeric',
    precision: 8,
    scale: 2,
    default: 14,
    transformer: decimalTransformer,
  })
  optimalStockDays!: number;

  /** Typical supplier lead time; stock that runs out sooner is CRITICAL. */
  @Column({ type: 'int', default: 3 })
  leadTimeDays!: number;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'varchar', nullable: true })
  notes!: string | null;

  @OneToMany(() => StockPurchase, (purchase) => purchase.item)
  purchases!: StockPurchase[];

  @OneToMany(() => StockLot, (lot) => lot.item)
  lots!: StockLot[];

  @OneToMany(() => StockConsumption, (consumption) => consumption.item)
  consumptions!: StockConsumption[];

  @OneToMany(() => StockAdjustment, (adjustment) => adjustment.item)
  adjustments!: StockAdjustment[];

  @OneToMany(() => CurrentStock, (current) => current.item)
  currentStock!: CurrentStock[];
}
