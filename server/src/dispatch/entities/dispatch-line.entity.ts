import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { decimalTransformer } from '../../inventory/utils/decimal.transformer';
import { Dispatch } from './dispatch.entity';

/**
 * One item leaving. `quantity` is what physically leaves, in the stock item's
 * own unit (e.g. 600 pieces). For a sale line, `saleQuantity` is the same goods
 * in the sale's unit (20 trays); the server derives one from the other, the
 * client never supplies both.
 */
@Entity('dispatch_lines')
@Check('chk_dispatch_line_quantity', '"quantity" > 0')
@Check('chk_dispatch_line_sale_quantity', '"saleQuantity" IS NULL OR "saleQuantity" > 0')
@Check(
  'chk_dispatch_line_sale_fields',
  `("saleLineId" IS NULL) = ("saleQuantity" IS NULL) AND ("saleQuantity" IS NULL) = ("saleUnitSnapshot" IS NULL)`,
)
@Index('uq_dispatch_line_position', ['dispatchId', 'position'], { unique: true })
@Index('idx_dispatch_line_stock_item', ['stockItemId'])
@Index('idx_dispatch_line_sale_line', ['saleLineId'])
export class DispatchLine extends BaseEntity {
  @Column({ type: 'uuid' })
  dispatchId!: string;

  @ManyToOne(() => Dispatch, (dispatch) => dispatch.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dispatchId' })
  dispatch!: Dispatch;

  /** 1-based display order within the dispatch. */
  @Column({ type: 'int' })
  position!: number;

  /** The inventory item that leaves. A plain id: no link to the Inventory tables. */
  @Column({ type: 'uuid' })
  stockItemId!: string;

  /** The sale line this fulfils. Null for non-sale dispatches. A plain id. */
  @Column({ type: 'uuid', nullable: true })
  saleLineId!: string | null;

  /** Item name when the dispatch was prepared (filled by the server from Inventory). */
  @Column({ type: 'varchar', length: 150 })
  productNameSnapshot!: string;

  /** The item's tracking unit at the time (filled by the server). */
  @Column({ type: 'varchar', length: 30 })
  unitSnapshot!: string;

  /** Physical quantity, in the item's tracking unit. */
  @Column({ type: 'numeric', precision: 14, scale: 3, transformer: decimalTransformer })
  quantity!: number;

  /** Quantity in the sale line's unit, for sale lines. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  saleQuantity!: number | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  saleUnitSnapshot!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  notes!: string | null;
}
