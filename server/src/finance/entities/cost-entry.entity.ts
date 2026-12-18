import { Check, Column, Entity, Index } from 'typeorm';
import { CostCategory } from '../enums/cost-category.enum';
import { CostEntryType } from '../enums/finance.enums';
import { LedgerEntryBase } from './ledger-entry.base';

@Entity('cost_entries')
@Index('idx_cost_farm_date', ['farmId', 'entryDate'])
@Index('idx_cost_farm_category', ['farmId', 'category'])
@Index('idx_cost_farm_flock', ['farmId', 'relatedFlockId'])
@Index('uq_cost_source', ['farmId', 'sourceType', 'sourceId'], {
  unique: true,
  where: '"sourceId" IS NOT NULL',
})
@Index('uq_cost_client_request', ['farmId', 'clientRequestId'], {
  unique: true,
  where: '"clientRequestId" IS NOT NULL',
})
@Check('chk_cost_amounts', '"totalAmount" > 0 AND "amountPaid" >= 0 AND "amountPaid" <= "totalAmount"')
export class CostEntry extends LedgerEntryBase {
  @Column({ type: 'enum', enum: CostEntryType, default: CostEntryType.EXPENSE })
  entryType!: CostEntryType;

  @Column({ type: 'enum', enum: CostCategory })
  category!: CostCategory;

  /** Inventory item this cost came from (feed price tracking per item). */
  @Column({ type: 'uuid', nullable: true })
  relatedInventoryItemId!: string | null;
}