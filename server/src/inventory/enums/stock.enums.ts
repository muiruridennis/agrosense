export enum StockCategory {
  FEED = 'feed',
  VACCINE = 'vaccine',
  MEDICATION = 'medication',
  SUPPLEMENT = 'supplement',
  DISINFECTANT = 'disinfectant',
  LITTER = 'litter',
  PACKAGING = 'packaging', // egg trays, feed bags, etc.
  FUEL = 'fuel', // gas / charcoal for brooding
  CONSUMABLE = 'consumable',
  EQUIPMENT = 'equipment',
}

/**
 * `unit` on a StockItem is the TRACKING unit (what consumption is recorded in,
 * e.g. kg of feed, doses of vaccine). `purchaseUnit` is what it is bought in
 * (e.g. 70 kg bag, 1000-dose vial) and is converted on purchase.
 */
export enum StockUnit {
  KG = 'kg',
  LITRE = 'litre',
  UNIT = 'unit',
  DOSE = 'dose',
  BAG = 'bag',
  BOTTLE = 'bottle',
  VIAL = 'vial',
  PACKET = 'packet',
  Piece = 'piece',
  BOX = 'box',
  ROLL = 'roll',
  OTHER = 'other',
}

export enum StockAdjustmentReason {
  SPOILAGE = 'spoilage',
  LOSS = 'loss',
  THEFT = 'theft',
  EXPIRED = 'expired',
  DAMAGED = 'damaged',
  RECOUNT = 'recount',
  OTHER = 'other',
}

export enum StockStatus {
  ADEQUATE = 'adequate',
  LOW = 'low',
  CRITICAL = 'critical',
  EXCESS = 'excess',
  UNKNOWN = 'unknown',
}

export enum StockAlertType {
  LOW_STOCK = 'low_stock',
  CRITICAL_STOCK = 'critical_stock',
  EXPIRY_WARNING = 'expiry_warning',
  EXPIRED = 'expired',
  OVERSTOCK = 'overstock',
  QUALITY_ISSUE = 'quality_issue',
}

export enum StockAlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

export enum StockAlertStatus {
  ACTIVE = 'active',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
}

/** Where a physical lot of stock came from. */
export enum StockLotSource {
  PURCHASE = 'purchase',
  ADJUSTMENT = 'adjustment', // surplus found on a recount
}

/** What operational record caused a consumption (used for idempotent sync). */
export enum StockConsumptionSource {
  MANUAL = 'manual',
  FLOCK_RECORD = 'flock_record',
  HEALTH_EVENT = 'health_event',
  VACCINATION = 'vaccination',
  DISPATCH = 'dispatch',
}

/** Which lots the lots list returns. */
export enum StockLotFilter {
  AVAILABLE = 'available', // stock left and not expired (what can be used today)
  EXPIRED = 'expired', // stock left but past expiry (needs a write-off)
  DEPLETED = 'depleted', // fully used up
  ALL = 'all',
}
