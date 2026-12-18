import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { SaleUnit } from '../enums/sale.enums';
import { decimalTransformer } from '../utils/decimal.transformer';
import { Sale } from './sale.entity';

/**
 * One priced line of a sale (for example "Medium eggs, 20 trays @ 450").
 * Lines are replaced as a set while the sale is still editable; once the
 * buyer confirms, they are frozen along with the rest of the terms.
 */
@Entity('sale_lines')
@Index('uq_sale_line_position', ['saleId', 'position'], { unique: true })
@Check('chk_sale_line_amounts', '"quantity" > 0 AND "unitPrice" >= 0 AND "lineTotal" >= 0')
export class SaleLine extends BaseEntity {
  @Column({ type: 'uuid' })
  saleId!: string;

  @ManyToOne(() => Sale, (sale) => sale.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'saleId', foreignKeyConstraintName: 'FK_sale_lines_sale' })
  sale!: Sale;

  /** 1-based display order within the sale. */
  @Column({ type: 'int' })
  position!: number;

  @Column({ type: 'varchar', length: 150 })
  description!: string;

  /**
   * Egg size/class from grading, when the line is graded eggs. Plain uuid on
   * purpose (no FK): the grading design is not final and Sales must not
   * depend on that module's tables.
   */
  @Column({ type: 'uuid', nullable: true })
  eggGradeId!: string | null;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantity!: number;

  @Column({ type: 'enum', enum: SaleUnit, enumName: 'sale_line_unit_enum' })
  unit!: SaleUnit;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 4,
    transformer: decimalTransformer,
  })
  unitPrice!: number;

  /** quantity x unitPrice, rounded to 2 decimals by the server. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: decimalTransformer,
  })
  lineTotal!: number;
}
