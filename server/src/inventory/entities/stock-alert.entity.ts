import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import {
  StockAlertSeverity,
  StockAlertStatus,
  StockAlertType,
} from '../enums/stock.enums';
import { StockItem } from './stock-item.entity';

@Entity('stock_alerts')
@Index('idx_stock_alert_farm_status', ['farmId', 'alertStatus'])
@Index('uq_stock_alert_open_dedupe', ['farmId', 'itemId', 'dedupeKey'], {
  unique: true,
  where: `"alertStatus" <> 'resolved' AND "dedupeKey" IS NOT NULL`,
})
export class StockAlert extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  /** Set for per-batch alerts (expiry). */
  @Column({ type: 'uuid', nullable: true })
  lotId!: string | null;

  @Column({ type: 'enum', enum: StockAlertType })
  alertType!: StockAlertType;

  /**
   * Identifies the condition an alert describes, e.g. 'low_stock',
   * 'expired:<lotId>', 'quality:adjustment:<id>'. At most one non-resolved
   * alert exists per (farm, item, dedupeKey). Null only on pre-existing rows.
   */
  @Column({ type: 'varchar', length: 100, nullable: true })
  dedupeKey!: string | null;

  @Column({ type: 'varchar', length: 300 })
  message!: string;

  @Column({ type: 'text', nullable: true })
  details!: string | null;

  @Column({
    type: 'enum',
    enum: StockAlertSeverity,
    default: StockAlertSeverity.WARNING,
  })
  severity!: StockAlertSeverity;

  @Column({
    type: 'enum',
    enum: StockAlertStatus,
    default: StockAlertStatus.ACTIVE,
  })
  alertStatus!: StockAlertStatus;

  @Column({ type: 'timestamptz', nullable: true })
  acknowledgedAt!: Date | null;

  @Column({ type: 'varchar', nullable: true })
  acknowledgedBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  resolutionNotes!: string | null;
}