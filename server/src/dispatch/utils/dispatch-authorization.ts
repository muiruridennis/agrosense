import { DispatchAuthorizationReason, DispatchPurpose } from '../enums/dispatch.enums';
import { QTY_TOLERANCE } from './dispatch-units';

export interface AuthorizationInput {
  purpose: DispatchPurpose;
  /** This dispatch's lines that fulfil sale lines. */
  lines: { saleLineId: string | null; saleQuantity: number | null }[];
  /** What each sale line sold, in the sale's unit. */
  sold: Map<string, number>;
  /** Already dispatched (released) against each sale line by OTHER dispatches. */
  alreadyDispatched: Map<string, number>;
}

export interface AuthorizationDecision {
  required: boolean;
  reason: DispatchAuthorizationReason | null;
}

/**
 * Stock leaving without a sale needs a manager's say-so (that is where
 * leakage hides), and so does sending more than was sold. Everything else, an
 * on-plan delivery of a sale, does not.
 */
export function decideAuthorization(i: AuthorizationInput): AuthorizationDecision {
  if (i.purpose !== DispatchPurpose.SALE) {
    return { required: true, reason: DispatchAuthorizationReason.NON_SALE_PURPOSE };
  }
  const thisDispatch = new Map<string, number>();
  for (const l of i.lines) {
    if (!l.saleLineId || l.saleQuantity === null) continue;
    thisDispatch.set(l.saleLineId, (thisDispatch.get(l.saleLineId) ?? 0) + l.saleQuantity);
  }
  for (const [lineId, qty] of thisDispatch) {
    const total = (i.alreadyDispatched.get(lineId) ?? 0) + qty;
    if (total > (i.sold.get(lineId) ?? 0) + QTY_TOLERANCE) {
      return { required: true, reason: DispatchAuthorizationReason.OVER_DELIVERY };
    }
  }
  return { required: false, reason: null };
}
