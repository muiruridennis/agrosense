import { Check, Column, Entity, Index } from 'typeorm';
import { RevenueCategory } from '../enums/revenue-category.enum';
import { LedgerEntryBase } from './ledger-entry.base';

@Entity('revenue_entries')
@Index('idx_revenue_farm_date', ['farmId', 'entryDate'])
@Index('idx_revenue_farm_category', ['farmId', 'category'])
@Index('idx_revenue_farm_flock', ['farmId', 'relatedFlockId'])
@Index('idx_revenue_farm_buyer', ['farmId', 'buyerId'])
@Index('uq_revenue_source', ['farmId', 'sourceType', 'sourceId'], {
  unique: true,
  where: '"sourceId" IS NOT NULL',
})
@Index('uq_revenue_client_request', ['farmId', 'clientRequestId'], {
  unique: true,
  where: '"clientRequestId" IS NOT NULL',
})
@Check(
  'chk_revenue_amounts',
  '"totalAmount" > 0 AND "amountPaid" >= 0 AND "amountPaid" <= "totalAmount"',
)
export class RevenueEntry extends LedgerEntryBase {
  @Column({ type: 'enum', enum: RevenueCategory })
  category!: RevenueCategory;

  /**
   * Who bought. A plain id: buyers now belong to the Sales module, so Finance
   * keeps no database link to them (the migration dropped the foreign key).
   * `counterparty` holds the display name copied from the buyer.
   */
  @Column({ type: 'uuid', nullable: true })
  buyerId!: string | null;

  /**
   * For entries mirrored from a sale (sourceType = SALES_MODULE): the sale
   * revision this entry reflects. Events with an older or equal revision are
   * ignored, so replays and out-of-order delivery cannot undo a newer change.
   */
  @Column({ type: 'int', nullable: true })
  sourceRevision!: number | null;
}
