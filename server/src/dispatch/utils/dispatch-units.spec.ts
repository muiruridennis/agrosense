import { BadRequestException } from '@nestjs/common';
import { sameQuantity, toStockQuantity, unitFactor } from './dispatch-units';

describe('toStockQuantity', () => {
  it('converts trays of eggs to pieces', () => {
    expect(toStockQuantity(20, 'tray', 'unit')).toBe(600);
    expect(toStockQuantity(0.5, 'tray', 'unit')).toBe(15);
  });
  it('leaves matching units alone', () => {
    expect(toStockQuantity(7.25, 'kg', 'kg')).toBe(7.25);
    expect(toStockQuantity(3, 'egg', 'unit')).toBe(3);
    expect(toStockQuantity(2, 'bag', 'bag')).toBe(2);
  });
  it('refuses a conversion it does not know instead of guessing', () => {
    expect(() => toStockQuantity(5, 'kg', 'unit')).toThrow(BadRequestException);
    expect(() => toStockQuantity(5, 'tray', 'kg')).toThrow(/Cannot convert tray/);
    expect(unitFactor('litre', 'kg')).toBeNull();
  });
  it('treats differences below the stored precision as equal', () => {
    expect(sameQuantity(600, 600.0004)).toBe(true);
    expect(sameQuantity(600, 600.01)).toBe(false);
  });
});
