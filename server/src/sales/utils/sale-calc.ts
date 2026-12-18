import { BadRequestException } from '@nestjs/common';
import { PaymentTerms, SaleUnit } from '../enums/sale.enums';
import { round2, round4 } from './sales.utils';

export const MAX_SALE_LINES = 50;

export interface SaleLineInput {
  description: string;
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  eggGradeId?: string | null;
}

export interface ResolvedSaleLine {
  position: number;
  description: string;
  eggGradeId: string | null;
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  lineTotal: number;
}

/**
 * Turns client lines into priced lines and a server-computed total.
 * A lump-sum sale is one line: quantity 1, unit "unit", unitPrice = the amount.
 * `expectedTotal` is only a typo check: a client total that disagrees with the
 * lines by more than KES 1 is rejected.
 */
export function resolveLines(
  input: SaleLineInput[],
  expectedTotal?: number | null,
): { lines: ResolvedSaleLine[]; total: number } {
  if (!Array.isArray(input) || input.length === 0) {
    throw new BadRequestException('A sale needs at least one line');
  }
  if (input.length > MAX_SALE_LINES) {
    throw new BadRequestException(`A sale can have at most ${MAX_SALE_LINES} lines`);
  }

  const lines = input.map((l, i): ResolvedSaleLine => {
    const n = i + 1;
    const description = l.description?.trim();
    if (!description) throw new BadRequestException(`Line ${n} needs a description`);
    if (!(l.quantity > 0)) {
      throw new BadRequestException(`Line ${n}: quantity must be greater than zero`);
    }
    if (!(l.unitPrice >= 0)) {
      throw new BadRequestException(`Line ${n}: unit price cannot be negative`);
    }
    const unitPrice = round4(l.unitPrice);
    return {
      position: n,
      description,
      eggGradeId: l.eggGradeId ?? null,
      quantity: l.quantity,
      unit: l.unit,
      unitPrice,
      lineTotal: round2(l.quantity * unitPrice),
    };
  });

  const total = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));
  if (!(total > 0)) throw new BadRequestException('Total must be greater than zero');

  if (expectedTotal !== undefined && expectedTotal !== null) {
    if (Math.abs(total - expectedTotal) > 1) {
      throw new BadRequestException(
        `Total ${expectedTotal} does not match the lines (${total}). Check the figures.`,
      );
    }
  }
  return { lines, total };
}

/** CASH = fully paid at the time of sale; anything less is CREDIT. */
export function deriveTerms(total: number, paid: number): PaymentTerms {
  return paid + 0.001 >= total ? PaymentTerms.CASH : PaymentTerms.CREDIT;
}
