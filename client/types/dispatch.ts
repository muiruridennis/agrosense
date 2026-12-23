// types/dispatch.ts
// Mirrors backend dispatch/enums/dispatch.enums.ts + entities + dispatch.types.ts

// ── Enums (mirror dispatch.enums.ts exactly) ─────────────────────────────────
export enum DispatchPurpose {
  SALE = "SALE",
  SAMPLE = "SAMPLE",
  INTERNAL_USE = "INTERNAL_USE",
  DONATION = "DONATION",
  OTHER = "OTHER",
}

export enum DispatchStatus {
  DRAFT = "DRAFT",
  READY = "READY",
  DISPATCHED = "DISPATCHED",
  CANCELLED = "CANCELLED",
  VOIDED = "VOIDED",
}

export enum DispatchReceiptStatus {
  PENDING = "PENDING",
  RECEIVED = "RECEIVED",
  DISPUTED = "DISPUTED",
}

export enum DispatchAuthorizationReason {
  NON_SALE_PURPOSE = "NON_SALE_PURPOSE",
  OVER_DELIVERY = "OVER_DELIVERY",
}

export enum DispatchAuditAction {
  CREATED = "CREATED",
  UPDATED = "UPDATED",
  MARKED_READY = "MARKED_READY",
  AUTHORIZED = "AUTHORIZED",
  DISPATCHED = "DISPATCHED",
  CANCELLED = "CANCELLED",
  VOIDED = "VOIDED",
  RECEIPT_CONFIRMED = "RECEIPT_CONFIRMED",
  RECEIPT_DISPUTED = "RECEIPT_DISPUTED",
}

// ── Entities ──────────────────────────────────────────────────────────────────
export interface DispatchLine {
  id: string;
  dispatchId: string;
  position: number;
  stockItemId: string;
  saleLineId: string | null;
  productNameSnapshot: string;
  unitSnapshot: string;
  quantity: number;         // physical, in the stock item's unit
  saleQuantity: number | null; // in the sale line's unit, for sale lines
  saleUnitSnapshot: string | null;
  notes: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Dispatch {
  id: string;
  farmId: string;
  dispatchNumber: string;
  dispatchDate: string; // YYYY-MM-DD
  purpose: DispatchPurpose;
  status: DispatchStatus;
  receiptStatus: DispatchReceiptStatus | null;
  saleId: string | null;
  saleReceiptNumber: string | null;
  recipientName: string | null;
  recipientPhone: string | null;
  destinationLocation: string | null;
  notes: string | null;
  preparedBy: string | null;
  authorizationRequired: boolean;
  authorizationReason: DispatchAuthorizationReason | null;
  authorizedBy: string | null;
  authorizedAt: string | null;
  readyAt: string | null;
  dispatchedAt: string | null;
  dispatchedBy: string | null;
  receivedAt: string | null;
  receivedByName: string | null;
  receivedByPhone: string | null;
  receiptNotes: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;
  clientRequestId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /dispatches/:id returns the dispatch with its lines; on READY also an
 *  advisory stock check (never the authority — release re-checks atomically). */
export interface StockCheckLine {
  stockItemId: string;
  name: string;
  unit: string;
  requested: number;
  available: number;
  sufficient: boolean;
}

export interface DispatchView extends Dispatch {
  lines?: DispatchLine[];
  stockCheck?: StockCheckLine[];
}

export interface DispatchAuditEntry {
  id: string;
  action: DispatchAuditAction;
  actorId: string | null;
  reason: string | null;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

// ── Inputs ────────────────────────────────────────────────────────────────────
export interface CreateDispatchLineInput {
  stockItemId?: string | null;
  saleLineId?: string | null;
  quantity?: number | null;
  saleQuantity?: number | null;
  notes?: string | null;
}

export interface CreateDispatchInput {
  farmId: string;
  actorId: string;
  dispatchDate: string;
  purpose: DispatchPurpose;
  saleId?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  destinationLocation?: string | null;
  notes?: string | null;
  clientRequestId?: string | null;
  lines: CreateDispatchLineInput[];
}

export interface UpdateDispatchInput {
  dispatchDate?: string;
  purpose?: DispatchPurpose;
  saleId?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  destinationLocation?: string | null;
  notes?: string | null;
  lines?: CreateDispatchLineInput[];
}

export interface CancelDispatchInput {
  reason: string;
}

export interface VoidDispatchInput {
  reason: string;
}

export interface ReceiptInput {
  receivedByName?: string | null;
  receivedByPhone?: string | null;
  notes?: string | null;
}

export interface DispatchFilters {
  status?: DispatchStatus;
  purpose?: DispatchPurpose;
  saleId?: string;
  from?: string;
  to?: string;
  search?: string;
  limit: number;
  offset: number;
}

export interface DispatchListResult {
  items: DispatchView[];
  total: number;
}