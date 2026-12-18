import { StockAlertSeverity, StockAlertType, StockCategory, StockConsumptionSource } from "./stock.enums";

export interface ConsumeInput {
  farmId: string;
  itemId: string;
  /** Tracking units (kg, dose, ...). */
  quantity: number;
  /** YYYY-MM-DD (farm-local). Use the operational record's own date. */
  consumptionDate: string;
  userId: string | null;
  flockId?: string | null;
  sourceType?: StockConsumptionSource;
  sourceId?: string | null;
  reason?: string | null;
  notes?: string | null;
}

export interface ConsumptionFilters {
  itemId?: string;
  flockId?: string;
  /** Inclusive, YYYY-MM-DD. */
  from?: string;
  to?: string;
  /** Only usage created by this kind of record. */
  sourceType?: StockConsumptionSource;
  /** Default true. False hides voided rows. */
  includeVoided?: boolean;
  limit: number;
  offset: number;
}

export interface AdjustmentFilters {
  itemId?: string;
  reason?: string;
  /** Inclusive, YYYY-MM-DD. */
  from?: string;
  to?: string;
  limit: number;
  offset: number;
}

export interface LotFilters {
  itemId?: string;
  /** Defaults to AVAILABLE. */
  status?: string;
  limit: number;
  offset: number;
}

export type FinanceAckKind =
  | 'consumption_posted'
  | 'consumption_reversed'
  | 'adjustment_posted'
  | 'purchase_posted'
  | 'purchase_reversed';

export type AllocationMode = 'usable' | 'expired' | 'any';

export interface DesiredAlert {
  alertType: StockAlertType;
  severity: StockAlertSeverity;
  message: string;
  lotId: string | null;
}

/** Alert types owned by the evaluation engine (it creates AND auto-resolves them). */
export const MANAGED_ALERT_TYPES: StockAlertType[] = [
  StockAlertType.LOW_STOCK,
  StockAlertType.CRITICAL_STOCK,
  StockAlertType.EXPIRY_WARNING,
  StockAlertType.EXPIRED,
  StockAlertType.OVERSTOCK,
];

export const EXPIRY_WARNING_DAYS: Partial<Record<StockCategory, number>> = {
  [StockCategory.VACCINE]: 14,
  [StockCategory.MEDICATION]: 14,
};
export const DEFAULT_EXPIRY_WARNING_DAYS = 7;
export const SUMMARY_EXPIRY_WINDOW_DAYS = 14;
export const FINANCE_REPLAY_AFTER_MINUTES = 10;

export const EDITABLE_ITEM_FIELDS = [
  'category',
  'name',
  'description',
  'unit',
  'purchaseUnit',
  'unitsPerPurchaseUnit',
  'minStockLevel',
  'optimalStockDays',
  'leadTimeDays',
  'notes',
  'isActive',
] as const;