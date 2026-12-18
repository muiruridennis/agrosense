import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { StockItem } from '../../inventory/entities/stock-item.entity';
import { FlockRecord } from './flock-record.entity';

/**
 * An item-level quantity recorded as consumed by one flock on one daily record.
 *
 * This is an operational record only. Saving this row does not deduct stock;
 * inventory synchronization happens later when the flock record is approved.
 */
@Entity('flock_record_consumptions')
@Unique('UQ_flock_record_consumption_item', ['flockRecordId', 'itemId'])
@Index('IDX_flock_record_consumption_record', ['flockRecordId'])
@Index('IDX_flock_record_consumption_item', ['itemId'])
@Check('CHK_flock_record_consumption_quantity_positive', '"quantity" > 0')
export class FlockRecordConsumption extends BaseEntity {
  @Column({ type: 'uuid' })
  flockRecordId!: string;

  @ManyToOne(() => FlockRecord, (record) => record.consumptions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'flockRecordId' })
  flockRecord!: FlockRecord;

  @Column({ type: 'uuid' })
  itemId!: string;

  @ManyToOne(() => StockItem, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'itemId' })
  item!: StockItem;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes!: string | null;
}
