import { DispatchAuthorizationReason, DispatchPurpose } from '../enums/dispatch.enums';
import { decideAuthorization } from './dispatch-authorization';

const sold = new Map([['L1', 30], ['L2', 10]]);
const none = new Map<string, number>();

describe('decideAuthorization', () => {
  it('requires authorization for every non-sale purpose', () => {
    for (const purpose of [DispatchPurpose.SAMPLE, DispatchPurpose.INTERNAL_USE, DispatchPurpose.DONATION, DispatchPurpose.OTHER]) {
      expect(decideAuthorization({ purpose, lines: [], sold: none, alreadyDispatched: none })).toEqual({ required: true, reason: DispatchAuthorizationReason.NON_SALE_PURPOSE });
    }
  });
  it('does not require it for a delivery within what was sold', () => {
    const d = decideAuthorization({ purpose: DispatchPurpose.SALE, lines: [{ saleLineId: 'L1', saleQuantity: 20 }], sold, alreadyDispatched: none });
    expect(d).toEqual({ required: false, reason: null });
  });
  it('allows delivering exactly the remainder', () => {
    const d = decideAuthorization({ purpose: DispatchPurpose.SALE, lines: [{ saleLineId: 'L1', saleQuantity: 10 }], sold, alreadyDispatched: new Map([['L1', 20]]) });
    expect(d.required).toBe(false);
  });
  it('requires it when earlier dispatches plus this one exceed the sale', () => {
    const d = decideAuthorization({ purpose: DispatchPurpose.SALE, lines: [{ saleLineId: 'L1', saleQuantity: 15 }], sold, alreadyDispatched: new Map([['L1', 20]]) });
    expect(d).toEqual({ required: true, reason: DispatchAuthorizationReason.OVER_DELIVERY });
  });
  it('adds up several lines of the same dispatch that point at one sale line', () => {
    const d = decideAuthorization({ purpose: DispatchPurpose.SALE, lines: [{ saleLineId: 'L2', saleQuantity: 6 }, { saleLineId: 'L2', saleQuantity: 6 }], sold, alreadyDispatched: none });
    expect(d.reason).toBe(DispatchAuthorizationReason.OVER_DELIVERY);
  });
  it('judges each sale line on its own', () => {
    const d = decideAuthorization({ purpose: DispatchPurpose.SALE, lines: [{ saleLineId: 'L1', saleQuantity: 30 }, { saleLineId: 'L2', saleQuantity: 10 }], sold, alreadyDispatched: none });
    expect(d.required).toBe(false);
  });
});
