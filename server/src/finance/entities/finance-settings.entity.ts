import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { decimalTransformer } from '../utils/finance.utils';

/**
 * Cash position = opening balance + payments in - payments out since the
 * opening date. Only as accurate as the payments that get recorded.
 */
@Entity('finance_settings')
@Index('uq_finance_settings_farm', ['farmId'], { unique: true })
export class FinanceSettings extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  openingCashBalance!: number;

  @Column({ type: 'date', nullable: true })
  openingBalanceDate!: string | null;

  /** Last receipt number handed out for this farm. Incremented under a row lock. */
  @Column({ type: 'int', default: 0 })
  receiptSequence!: number;
}