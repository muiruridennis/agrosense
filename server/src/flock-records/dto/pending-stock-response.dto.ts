// flock-records/dtos/pending-stock-response.dto.ts

/** Stock quantity and how many records it spans, for one record status. */
export class PendingStockBucketDto {
  /** In the item's tracking unit (kg, dose…). */
  quantity!: number;
  records!: number;
}

/**
 * Stock that daily flock records have ALREADY LOGGED but that inventory has not
 * deducted yet, because stock is only deducted when a record is approved.
 *
 *  submitted — waiting for review; will be deducted when approved
 *  draft     — saved but not yet submitted
 *  flagged   — sent back for correction; will be re-submitted
 *
 * Read-only and derived from the records themselves; nothing here has touched
 * stock or Finance.
 */
export class PendingStockItemDto {
  itemId!: string;
  submitted!: PendingStockBucketDto;
  draft!: PendingStockBucketDto;
  flagged!: PendingStockBucketDto;
}