import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { CostCategory } from '../enums/cost-category.enum';
import { decimalTransformer } from '../utils/finance.utils';

/** A plan only: actual spend is computed live from the ledger, never stored. */
@Entity('budget_lines')
@Index('uq_budget_farm_period_category', ['farmId', 'period', 'category'], { unique: true })
@Check('chk_budget_period', `"period" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'`)
export class BudgetLine extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  /** YYYY-MM */
  @Column({ type: 'varchar', length: 7 })
  period!: string;

  @Column({ type: 'enum', enum: CostCategory })
  category!: CostCategory;

  @Column({ type: 'numeric', precision: 14, scale: 2, transformer: decimalTransformer })
  amount!: number;

  @Column({ type: 'varchar', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', nullable: true })
  updatedBy!: string | null;
}