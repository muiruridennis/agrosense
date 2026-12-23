// types/inventory.ts

// ── Enums (must mirror backend `stock.enums.ts`) ──────────────────────────
export enum StockCategory {
  FEED = "feed",
  VACCINE = "vaccine",
  MEDICATION = "medication",
  SUPPLEMENT = "supplement",
  DISINFECTANT = "disinfectant",
  LITTER = "litter",
  PACKAGING = "packaging",
  FUEL = "fuel",
  CONSUMABLE = "consumable",
  EQUIPMENT = "equipment",
}

export enum StockUnit {
  KG = "kg",
  LITRE = "litre",
  UNIT = "unit",
  DOSE = "dose",
  BAG = "bag",
  BOTTLE = "bottle",
  VIAL = "vial",
  PACKET = "packet",
}

export enum StockStatus {
  ADEQUATE = "adequate",
  LOW = "low",
  CRITICAL = "critical",
  EXCESS = "excess",
  UNKNOWN = "unknown",
}

export enum StockAlertType {
  LOW_STOCK = "low_stock",
  CRITICAL_STOCK = "critical_stock",
  EXPIRY_WARNING = "expiry_warning",
  EXPIRED = "expired",
  OVERSTOCK = "overstock",
  QUALITY_ISSUE = "quality_issue",
}

export enum StockAlertSeverity {
  INFO = "info",
  WARNING = "warning",
  CRITICAL = "critical",
}

export enum StockAlertStatus {
  ACTIVE = "active",
  ACKNOWLEDGED = "acknowledged",
  RESOLVED = "resolved",
}

export enum StockAdjustmentReason {
  SPOILAGE = "spoilage",
  LOSS = "loss",
  THEFT = "theft",
  EXPIRED = "expired",
  DAMAGED = "damaged",
  RECOUNT = "recount",
  OTHER = "other",
}

export enum StockConsumptionSource {
  MANUAL = "manual",
  FLOCK_RECORD = "flock_record",
  HEALTH_EVENT = "health_event",
  VACCINATION = "vaccination",
}

// ── Entities ───────────────────────────────────────────────────────────────
export interface StockItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  category: StockCategory;
  name: string;
  description: string | null;
  unit: StockUnit;
  purchaseUnit: StockUnit | null;
  unitsPerPurchaseUnit: number;
  minStockLevel: number;
  optimalStockDays: number;
  leadTimeDays: number;
  isActive: boolean;
  notes: string | null;
}

export interface CurrentStock {
  id: string | null;
  farmId: string;
  itemId: string;
  itemName: string;
  category: StockCategory;
  unit: StockUnit;
  purchaseUnit: StockUnit | null;
  unitsPerPurchaseUnit: number;
  quantityOnHand: number;
  quantityInPurchaseUnits: number;
  stockValue: number;
  lastUpdated: string | null;
  daysSupply: number | null;
  estimatedRunoutDate: string | null;
  status: StockStatus;
  nearestExpiryDate: string | null;
  nearestExpiryBatchNumber: string | null;
  avgDailyConsumption: number | null;
  avgDailyConsumption30Days: number | null;
  minStockLevel: number;
  optimalStockDays: number;
  leadTimeDays: number;
  isActive: boolean;
}

export interface StockPurchase {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  itemId: string;
  purchaseDate: string;
  quantity: number;
  costPerUnit: number;
  baseQuantity: number;
  costPerBaseUnit: number;
  totalCost: number;
  supplierName: string;
  supplierPhone: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  deliveryDate: string | null;
  invoiceNumber: string | null;
  qualityCheck: Record<string, unknown> | null;
  notes: string | null;
  recordedBy: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;

  // Payment at purchase time and credit terms (later payments live in Finance).
  dueDate?: string | null;
  paidAmount?: number | null;
  paidDate?: string | null;
  /** A Finance payment method: cash | mpesa | bank | other */
  paymentMethod?: string | null;
  paymentReference?: string | null;
  financePostedAt?: string | null;
  financeReversedAt?: string | null;
}

export interface StockConsumption {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  itemId: string;
  consumptionDate: string;
  quantity: number;
  totalCost: number;
  allocations: Array<{
    lotId: string;
    batchNumber: string | null;
    expiryDate: string | null;
    quantity: number;
    costPerBaseUnit: number;
  }>;
  flockId: string | null;
  sourceType: StockConsumptionSource;
  sourceId: string | null;
  consumptionReason: string | null;
  notes: string | null;
  recordedBy: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;
  financePostedAt: string | null;
  financeReversedAt: string | null;
}

export interface StockAdjustment {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  itemId: string;
  adjustmentDate: string;
  quantityChange: number;
  countedQuantity: number | null;
  reason: StockAdjustmentReason;
  description: string;
  totalCost: number;
  allocations: Array<{
    lotId: string;
    batchNumber: string | null;
    expiryDate: string | null;
    quantity: number;
    costPerBaseUnit: number;
  }> | null;
  recordedBy: string | null;
  recordedByActor?: UserReference | null;
  financePostedAt: string | null;
}

export interface StockAlert {
  id: string;
  createdAt: string;
  updatedAt?: string;
  farmId: string;
  itemId: string;
  itemName: string;
  lotId: string | null;
  alertType: StockAlertType;
  dedupeKey?: string | null;
  message: string;
  details: string | null;
  severity: StockAlertSeverity;
  alertStatus: StockAlertStatus;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  acknowledgedByActor?: UserReference | null;
  resolvedAt: string | null;
  resolutionNotes: string | null;
}

export interface StockStatusSummary {
  totalItems: number;
  adequateStock: number;
  lowStock: number;
  criticalStock: number;
  excessStock: number;
  unknownStatus: number;
  totalStockValue: number;
  itemsNearingExpiry: Array<{
    itemId: string;
    itemName: string;
    lotId: string;
    batchNumber: string | null;
    expiryDate: string;
    daysUntilExpiry: number;
    quantityRemaining: number;
    unit: StockUnit;
  }>;
  itemsNeedingReorder: Array<{
    itemId: string;
    itemName: string;
    currentStock: number;
    minLevel: number;
    daysSupply: number | null;
    unit: StockUnit;
  }>;
}

// ── Create inputs (client-side) ────────────────────────────────────────────
export interface CreateStockItemInput {
  category: StockCategory;
  name: string;
  description?: string;
  unit: StockUnit;
  purchaseUnit?: StockUnit | null;
  unitsPerPurchaseUnit?: number;
  minStockLevel: number;
  optimalStockDays: number;
  leadTimeDays?: number;
  notes?: string;
}

export interface UpdateStockItemInput extends Partial<CreateStockItemInput> {
  isActive?: boolean;
}

export interface CreateStockPurchaseInput {
  itemId: string;
  purchaseDate: string;
  quantity: number;
  costPerUnit: number;
  supplierName: string;
  supplierPhone?: string;
  batchNumber?: string;
  expiryDate?: string;
  deliveryDate?: string;
  invoiceNumber?: string;
  qualityCheck?: {
    appearance?: string;
    smell?: string;
    moisture?: string;
    notes?: string;
    passedQC?: boolean;
  };
  /** Credit terms: the day the balance is due. */
  dueDate?: string;
  /** Paid when the purchase was recorded. Omit for a purchase on credit. */
  payment?: {
    amount: number;
    method: "cash" | "mpesa" | "bank" | "other";
    reference?: string;
    paidDate?: string;
  };
  notes?: string;
}

export interface CreateStockConsumptionInput {
  itemId: string;
  consumptionDate: string;
  quantity: number;
  flockId?: string | null;
  sourceType?: StockConsumptionSource;
  sourceId?: string | null;
  consumptionReason?: string;
  notes?: string;
}

export interface CreateStockAdjustmentInput {
  itemId: string;
  adjustmentDate: string;
  reason: StockAdjustmentReason;
  quantity?: number;
  countedQuantity?: number;
  description: string;
}

export interface VoidRecordInput {
  reason: string;
}

export interface ResolveAlertInput {
  notes?: string;
}

export enum StockLotSource {
  PURCHASE = "purchase",
  ADJUSTMENT = "adjustment",
}

export interface StockLot {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  itemId: string;
  sourceType: StockLotSource;
  purchaseId: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  receivedDate: string;
  quantityReceived: number;
  quantityRemaining: number;
  costPerBaseUnit: number;

  // Present on the lots endpoint (StockLotDto); optional so older callers compile.
  itemName?: string;
  supplierName?: string | null;
  invoiceNumber?: string | null;
  /** Negative = already expired; null = no expiry date. */
  daysUntilExpiry?: number | null;
  isExpired?: boolean;
  /** KES value of what is left in this lot. */
  remainingValue?: number;
}

export interface UpdateStockItemInput {
  category?: StockCategory;
  name?: string;
  description?: string;
  unit?: StockUnit;
  purchaseUnit?: StockUnit | null;
  unitsPerPurchaseUnit?: number;
  minStockLevel?: number;
  optimalStockDays?: number;
  leadTimeDays?: number;
  notes?: string;
  isActive?: boolean;
}
export interface AdjustmentsFilters {
  itemId?: string;
  reason?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}
export type LotStatus = "available" | "expired" | "depleted" | "all";

export interface UserReference {
  id: string;
  name: string;
}

// ── Pending stock (served by the flock-records module) ─────────────────────
export interface PendingStockBucket {
  /** Tracking units (kg, dose…). */
  quantity: number;
  records: number;
}

/**
 * Stock that daily flock records have logged but inventory hasn't deducted:
 * stock is deducted when a record is APPROVED.
 */
export interface PendingStockItem {
  itemId: string;
  /** Waiting for review — deducted when approved. */
  submitted: PendingStockBucket;
  draft: PendingStockBucket;
  /** Sent back for correction. */
  flagged: PendingStockBucket;
}

// ── Usage summary (GET …/inventory/consumption/summary) ────────────────────
/** Totals over every matching usage record, not one page of the list. */
export interface ConsumptionSummary {
  from: string | null;
  to: string | null;
  /** Live (non-voided) records. */
  records: number;
  /** Voided records matching the filter; excluded from every total. */
  voidedRecords: number;
  /** KES expensed to Finance. */
  totalCost: number;
  byItem: Array<{
    itemId: string;
    itemName: string;
    unit: StockUnit;
    /** In that item's own tracking unit — different units don't add up. */
    quantity: number;
    totalCost: number;
    records: number;
  }>;
  /** `flockId: null` = not attributed to a flock (general use). */
  byFlock: Array<{ flockId: string | null; totalCost: number; records: number }>;
}