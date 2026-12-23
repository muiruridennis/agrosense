import { DispatchPurpose, DispatchStatus } from '../enums/dispatch.enums';

/**
 * One line the client asks for. The server fills in everything else (item name,
 * unit, the physical quantity of a sale line), so the client cannot misstate it.
 *
 *  - A SALE dispatch line names the sale line it delivers and how much of it
 *    (`saleQuantity`, in the sale's unit, e.g. 20 trays). `stockItemId` is only
 *    needed when the sale line does not already say which item it sells.
 *  - Any other dispatch line names the stock item and the `quantity` in that
 *    item's own unit (e.g. 600 pieces).
 */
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
  /** Client-generated UUID that makes a retried request safe. */
  clientRequestId?: string | null;
  lines: CreateDispatchLineInput[];
}

/**
 * Edits a DRAFT. Omitted properties stay as they are; null clears a nullable
 * one. `lines`, when sent, replaces all lines, and must be sent whenever the
 * purpose or the sale changes.
 */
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
  farmId: string;
  dispatchId: string;
  actorId: string;
  reason: string;
}

export interface VoidDispatchInput {
  farmId: string;
  dispatchId: string;
  actorId: string;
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
  /** Inclusive, on the planned dispatch date. */
  from?: string;
  to?: string;
  search?: string;
  limit: number;
  offset: number;
}

/** Advisory only: stock is checked for real, atomically, when the goods are released. */
export interface StockCheckLine {
  stockItemId: string;
  name: string;
  unit: string;
  requested: number;
  available: number;
  sufficient: boolean;
}
