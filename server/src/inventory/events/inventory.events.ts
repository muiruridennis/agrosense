import {
  StockAdjustmentReason,
  StockAlertSeverity,
  StockAlertType,
  StockCategory,
  StockConsumptionSource,
  StockUnit,
} from '../enums/stock.enums';
import { LotAllocation } from '../entities/stock-lot.entity';

export const InventoryEvents = {
  /** Informational (cash/payables). Finance must NOT book an expense from this. */
  PURCHASE_RECORDED: 'inventory.purchase.recorded',
  PURCHASE_VOIDED: 'inventory.purchase.voided',
  /** Finance books the expense (cost entry with relatedFlockId) from this. */
  CONSUMPTION_RECORDED: 'inventory.consumption.recorded',
  /** Finance reverses the cost entry if `wasFinancePosted` is true. */
  CONSUMPTION_VOIDED: 'inventory.consumption.voided',
  /** Finance books a write-off expense when quantityChange < 0 and totalCost > 0. */
  ADJUSTMENT_RECORDED: 'inventory.adjustment.recorded',
  /** Internal: triggers analytics refresh + alert evaluation after commit. */
  STOCK_CHANGED: 'inventory.stock.changed',
  /** For the notifications module (SMS/push/email). */
  ALERT_RAISED: 'inventory.alert.raised',
} as const;

export interface InventoryEvent {
  name: string;
  payload: object;
}

export interface StockChangedPayload {
  farmId: string;
  itemId: string;
}

export interface PurchaseRecordedPayload {
  purchaseId: string;
  lotId: string;
  farmId: string;
  itemId: string;
  itemName: string;
  category: StockCategory;
  quantity: number; // purchase units
  baseQuantity: number; // tracking units
  unit: StockUnit;
  totalCost: number;
  supplier: string;
  invoiceNumber: string | null;
  purchaseDate: string;
  batchNumber: string | null;
  /** Credit terms, if given. */
  dueDate?: string | null;
  /** Present when the purchase was paid at the time. Finance records the payment. */
  payment?: {
    amount: number;
    method: string;
    reference: string | null;
    paidDate: string;
  } | null;
}

export interface PurchaseVoidedPayload {
  purchaseId: string;
  farmId: string;
  itemId: string;
  totalCost: number;
  reason: string;
}

export interface ConsumptionRecordedPayload {
  consumptionId: string;
  farmId: string;
  itemId: string;
  itemName: string;
  category: StockCategory;
  quantity: number;
  unit: StockUnit;
  totalCost: number; // KES to expense; idempotency key is consumptionId
  consumptionDate: string;
  flockId: string | null;
  sourceType: StockConsumptionSource;
  sourceId: string | null;
  allocations: LotAllocation[];
  replay: boolean; // true when re-published by the reconciliation sweep
}

export interface ConsumptionVoidedPayload {
  consumptionId: string;
  farmId: string;
  itemId: string;
  totalCost: number;
  flockId: string | null;
  sourceType: StockConsumptionSource;
  sourceId: string | null;
  wasFinancePosted: boolean;
  replay: boolean;
}

export interface AdjustmentRecordedPayload {
  adjustmentId: string;
  farmId: string;
  itemId: string;
  itemName: string;
  category: StockCategory;
  reason: StockAdjustmentReason;
  quantityChange: number; // signed
  unit: StockUnit;
  totalCost: number; // absolute KES value
  adjustmentDate: string;
  replay: boolean;
}

export interface AlertRaisedPayload {
  alertId: string;
  farmId: string;
  itemId: string;
  itemName: string;
  alertType: StockAlertType;
  severity: StockAlertSeverity;
  message: string;
}