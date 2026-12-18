import { DispatchPurpose } from '../enums/dispatch.enums';

/**
 * A line being added to a dispatch.
 *
 * quantity/unitSnapshot:
 *   Physical inventory quantity and unit.
 *
 * saleQuantity/saleUnitSnapshot:
 *   Optional commercial quantity and unit from the sale.
 *
 * These are deliberately separate because, for example,
 * 20 TRAYS sold may represent 600 PIECES in inventory.
 */
export interface CreateDispatchLineInput {
  stockItemId: string;
  saleLineId?: string | null;

  productNameSnapshot: string;
  unitSnapshot: string;

  quantity: number | string;

  saleQuantity?: number | string | null;
  saleUnitSnapshot?: string | null;

  notes?: string | null;
}

/**
 * Creates a new dispatch document in DRAFT status.
 */
export interface CreateDispatchInput {
  farmId: string;
  actorId: string;

  dispatchDate: string;
  purpose: DispatchPurpose;

  saleId?: string | null;
  buyerId?: string | null;

  destinationFarmId?: string | null;

  recipientName?: string | null;
  recipientPhone?: string | null;
  destinationLocation?: string | null;

  notes?: string | null;

  /**
   * Client-generated UUID used to prevent duplicate
   * dispatch creation when a request is retried.
   */
  clientRequestId?: string | null;

  lines: CreateDispatchLineInput[];
}

/**
 * Updates an existing DRAFT dispatch.
 *
 * When lines are supplied, they replace the entire
 * existing draft line collection.
 *
 * Omitted properties remain unchanged.
 * Explicit null values clear nullable properties.
 */
export interface UpdateDispatchInput {
  dispatchDate?: string;

  purpose?: DispatchPurpose;

  saleId?: string | null;
  buyerId?: string | null;

  destinationFarmId?: string | null;

  recipientName?: string | null;
  recipientPhone?: string | null;
  destinationLocation?: string | null;

  notes?: string | null;

  lines?: CreateDispatchLineInput[];
}

/**
 * Cancels a DRAFT or READY dispatch.
 */
export interface CancelDispatchInput {
  farmId: string;
  dispatchId: string;
  actorId: string;
  reason: string;
}

/**
 * Input contract for appending a dispatch audit event.
 */
export interface RecordDispatchAuditInput {
  farmId: string;
  dispatchId: string;
  actorId: string;

  action: string;

  reason?: string | null;

  changes?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}