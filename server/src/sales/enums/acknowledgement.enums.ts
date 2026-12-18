/**
 * SMS_CODE  The buyer's phone received the terms in an SMS with a one-time
 *           code, and the code was entered. Strongest evidence we can offer.
 * MANUAL    The farm attests the buyer agreed (for example a signed paper copy
 *           is kept). Weaker, and the receipt says so.
 */
export enum AckMethod {
  SMS_CODE = 'sms_code',
  MANUAL = 'manual',
}

/**
 * PENDING    code sent, waiting to be entered
 * CONFIRMED  terms agreed; the sale's terms are now locked
 * REPLACED   superseded by a newer request
 * FAILED     could not be sent, expired, too many wrong codes, or the sale
 *            changed after the code was sent
 */
export enum AckStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  REPLACED = 'replaced',
  FAILED = 'failed',
}
