import { BadRequestException } from '@nestjs/common';

/** Quantities are stored to 3 decimals; differences below this are rounding. */
export const QTY_TOLERANCE = 0.0005;

export const round3 = (n: number): number => Math.round((n + Number.EPSILON) * 1000) / 1000;

/**
 * How many STOCK units one SALE unit is. Sales sells eggs by the tray and
 * Inventory counts them as pieces ("unit"); weights and volumes match as is.
 * Anything not listed (and not the same unit) cannot be converted, and the
 * dispatch is refused rather than guessing.
 */
const STOCK_UNITS_PER_SALE_UNIT: Record<string, Record<string, number>> = {
  tray: { unit: 30 },
  egg: { unit: 1 },
  bird: { unit: 1 },
  unit: { unit: 1 },
  kg: { kg: 1 },
  litre: { litre: 1 },
  bag: { bag: 1 },
};

export function unitFactor(saleUnit: string, stockUnit: string): number | null {
  const f = STOCK_UNITS_PER_SALE_UNIT[saleUnit]?.[stockUnit];
  if (f !== undefined) return f;
  return saleUnit === stockUnit ? 1 : null;
}

/** Sale quantity (e.g. 20 trays) -> physical quantity in the stock item's unit (600 pieces). */
export function toStockQuantity(saleQuantity: number, saleUnit: string, stockUnit: string): number {
  const f = unitFactor(saleUnit, stockUnit);
  if (f === null) {
    throw new BadRequestException(
      `Cannot convert ${saleUnit} (the sale's unit) to ${stockUnit} (the stock item's unit). Check that the sale line points at the right stock item.`,
    );
  }
  return round3(saleQuantity * f);
}

export function sameQuantity(a: number, b: number): boolean {
  return Math.abs(a - b) <= QTY_TOLERANCE;
}
