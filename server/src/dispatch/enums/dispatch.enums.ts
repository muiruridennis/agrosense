/**
 * Dispatch domain enums.
 * Keep the values aligned with the PostgreSQL enum types in migrations.
 */
export enum DispatchPurpose {
  SALE = 'SALE',
  SAMPLE = 'SAMPLE',
  INTERNAL_USE = 'INTERNAL_USE',
  TRANSFER = 'TRANSFER',
  DONATION = 'DONATION',
  OTHER = 'OTHER',
}

export enum DispatchStatus {
  DRAFT = 'DRAFT',
  READY = 'READY',
  AUTHORIZED = 'AUTHORIZED',
  DISPATCHED = 'DISPATCHED',
  CANCELLED = 'CANCELLED',
  VOIDED = 'VOIDED',
}

export enum DispatchReceiptStatus {
  PENDING = 'PENDING',
  RECEIVED = 'RECEIVED',
  DISPUTED = 'DISPUTED',
}

export enum DispatchAuditAction {
  CREATED = 'CREATED',
  UPDATED = 'UPDATED',
  MARKED_READY = 'MARKED_READY',
  AUTHORIZED = 'AUTHORIZED',
  DISPATCHED = 'DISPATCHED',
  CANCELLED = 'CANCELLED',
  VOIDED = 'VOIDED',
  RECEIPT_CONFIRMED = 'RECEIPT_CONFIRMED',
  RECEIPT_DISPUTED = 'RECEIPT_DISPUTED',
}
