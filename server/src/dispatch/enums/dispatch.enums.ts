/**
 * Why goods left the farm. TRANSFER (farm to farm) is deliberately not here
 * yet: a transfer needs the receiving farm to take the stock in, which is its
 * own flow. Add it together with that flow.
 */
export enum DispatchPurpose {
  SALE = 'SALE',
  SAMPLE = 'SAMPLE',
  INTERNAL_USE = 'INTERNAL_USE',
  DONATION = 'DONATION',
  OTHER = 'OTHER',
}

/**
 * DRAFT       being prepared; editable
 * READY       checked and waiting to be released; no longer editable
 * DISPATCHED  stock has been issued and the goods have left
 * CANCELLED   abandoned before release (nothing to undo)
 * VOIDED      dispatched by mistake or returned; stock was restored
 */
export enum DispatchStatus {
  DRAFT = 'DRAFT',
  READY = 'READY',
  DISPATCHED = 'DISPATCHED',
  CANCELLED = 'CANCELLED',
  VOIDED = 'VOIDED',
}

export enum DispatchReceiptStatus {
  PENDING = 'PENDING',
  RECEIVED = 'RECEIVED',
  DISPUTED = 'DISPUTED',
}

/** Why a dispatch needs a manager's authorization before release. */
export enum DispatchAuthorizationReason {
  /** Stock leaving without a sale (sample, internal use, donation, other). */
  NON_SALE_PURPOSE = 'NON_SALE_PURPOSE',
  /** More than was sold is being sent for at least one sale line. */
  OVER_DELIVERY = 'OVER_DELIVERY',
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
