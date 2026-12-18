import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';

/** Per-farm sales settings. Today only the receipt counter. */
@Entity('sales_settings')
@Index('uq_sales_settings_farm', ['farmId'], { unique: true })
export class SalesSettings extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId', foreignKeyConstraintName: 'FK_sales_settings_farm' })
  farm!: Farm;

  /**
   * Last receipt number handed out for this farm. Incremented under a row
   * lock. Seeded from finance_settings.receiptSequence by the migration so
   * numbering continues without repeating.
   */
  @Column({ type: 'int', default: 0 })
  receiptSequence!: number;
}
