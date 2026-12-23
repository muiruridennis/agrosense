import { computeFulfilment } from './fulfilment.util';

const lines = [{ id: 'a', quantity: 10 }, { id: 'b', quantity: 5 }];
const m = (o: Record<string, number>) => new Map(Object.entries(o));

describe('computeFulfilment', () => {
  it('is none when nothing has left, or Dispatch is not installed', () => {
    expect(computeFulfilment(lines, undefined).status).toBe('none');
    expect(computeFulfilment(lines, m({})).status).toBe('none');
  });
  it('is partial while any line is short', () => {
    expect(computeFulfilment(lines, m({ a: 10 })).status).toBe('partial');
    expect(computeFulfilment(lines, m({ a: 4, b: 5 })).status).toBe('partial');
  });
  it('is complete when every line is delivered in full', () => {
    expect(computeFulfilment(lines, m({ a: 10, b: 5 })).status).toBe('complete');
  });
  it('is over as soon as one line has more than was sold', () => {
    expect(computeFulfilment(lines, m({ a: 12, b: 5 })).status).toBe('over');
  });
  it('reports sold and dispatched per line', () => {
    expect(computeFulfilment(lines, m({ a: 4 })).lines).toEqual([
      { lineId: 'a', sold: 10, dispatched: 4 },
      { lineId: 'b', sold: 5, dispatched: 0 },
    ]);
  });
});
