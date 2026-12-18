import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { decimalTransformer } from '../../inventory/utils/decimal.transformer';
import { Dispatch } from './dispatch.entity';

@Entity('dispatch_lines')
@Check('chk_dispatch_line_quantity', '"quantity" > 0')
@Check(
  'chk_dispatch_line_sale_quantity',
  '"saleQuantity" IS NULL OR "saleQuantity" > 0',
)
@Index('uq_dispatch_line_position', ['dispatchId', 'position'], {
  unique: true,
})
@Index('idx_dispatch_line_stock_item', ['stockItemId'])
@Index('idx_dispatch_line_sale_line', ['saleLineId'])
export class DispatchLine extends BaseEntity {
  @Column({ type: 'uuid' })
  dispatchId!: string;

  @ManyToOne(() => Dispatch, (dispatch) => dispatch.lines, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'dispatchId' })
  dispatch!: Dispatch;

  /** 1-based display order within the dispatch. */
  @Column({ type: 'int' })
  position!: number;

  /** External Inventory reference. */
  @Column({ type: 'uuid' })
  stockItemId!: string;

  /** External Sales reference; null for non-sale dispatches. */
  @Column({ type: 'uuid', nullable: true })
  saleLineId!: string | null;

  /** Historical item name at the time the dispatch was prepared. */
  @Column({ type: 'varchar', length: 150 })
  productNameSnapshot!: string;

  /** Historical tracking unit at the time the dispatch was prepared. */
  @Column({ type: 'varchar', length: 30 })
  unitSnapshot!: string;

  /** Physical inventory quantity. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    transformer: decimalTransformer,
  })
  quantity!: number;

  /** Commercial quantity from the original sale line. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  saleQuantity!: number | null;

  /** Commercial unit from the original sale line. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  saleUnitSnapshot!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  notes!: string | null;
}
