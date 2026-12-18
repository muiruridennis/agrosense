import { BadRequestException } from '@nestjs/common';
import { PaymentTerms, SaleUnit } from '../enums/sale.enums';
import { deriveTerms, resolveLines } from './sale-calc';

const line = (over: Partial<Parameters<typeof resolveLines>[0][0]> = {}) => ({
  description: 'Medium eggs',
  quantity: 20,
  unit: SaleUnit.TRAY,
  unitPrice: 450,
  ...over,
});

describe('resolveLines', () => {
  it('prices each line and sums the total', () => {
    const r = resolveLines([line(), line({ description: 'Large eggs', quantity: 10, unitPrice: 480 })]);
    expect(r.lines.map((l) => l.lineTotal)).toEqual([9000, 4800]);
    expect(r.lines.map((l) => l.position)).toEqual([1, 2]);
    expect(r.total).toBe(13800);
  });

  it('rounds line totals to 2 decimals', () => {
    const r = resolveLines([line({ quantity: 3, unitPrice: 33.3333 })]);
    expect(r.lines[0].lineTotal).toBe(100);
    expect(r.total).toBe(100);
  });

  it('accepts a lump sum as one line', () => {
    const r = resolveLines([line({ quantity: 1, unit: SaleUnit.UNIT, unitPrice: 2500 })]);
    expect(r.total).toBe(2500);
  });

  it('allows a small typo tolerance but rejects a mismatched expected total', () => {
    expect(() => resolveLines([line()], 9000.5)).not.toThrow();
    expect(() => resolveLines([line()], 9500)).toThrow(BadRequestException);
  });

  it.each([
    ['no lines', []],
    ['blank description', [line({ description: '  ' })]],
    ['zero quantity', [line({ quantity: 0 })]],
    ['negative price', [line({ unitPrice: -1 })]],
    ['zero total', [line({ unitPrice: 0 })]],
  ])('rejects %s', (_name, input) => {
    expect(() => resolveLines(input as never)).toThrow(BadRequestException);
  });

  it('rejects more than 50 lines', () => {
    expect(() => resolveLines(Array.from({ length: 51 }, () => line()))).toThrow(BadRequestException);
  });
});

describe('deriveTerms', () => {
  it('is CASH only when fully paid', () => {
    expect(deriveTerms(1000, 1000)).toBe(PaymentTerms.CASH);
    expect(deriveTerms(1000, 999.99)).toBe(PaymentTerms.CREDIT);
    expect(deriveTerms(1000, 0)).toBe(PaymentTerms.CREDIT);
  });
});
