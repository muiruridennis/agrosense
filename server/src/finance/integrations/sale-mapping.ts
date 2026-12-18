import type { SaleChangedPayload } from '../../sales/events/sale.events';
import { FinanceUnit, PaymentMethod } from '../enums/finance.enums';
import { RevenueCategory } from '../enums/revenue-category.enum';
import { round2, round3, round4 } from '../utils/finance.utils';

/**
 * Pure translation of a SaleChanged event into ledger fields. Sales and
 * Finance share no enums on purpose; they share values, and a value Finance
 * does not know fails loudly here instead of being stored as something else.
 */

function fromValue<E extends Record<string, string>>(
  en: E,
  value: string,
  label: string,
): E[keyof E] {
  if ((Object.values(en) as string[]).includes(value)) return value as E[keyof E];
  throw new Error(`Finance does not know ${label} "${value}"`);
}

export const toRevenueCategory = (v: string): RevenueCategory =>
  fromValue(RevenueCategory, v, 'sale category');
export const toFinanceUnit = (v: string): FinanceUnit =>
  fromValue(FinanceUnit, v, 'sale unit');
export const toPaymentMethod = (v: string): PaymentMethod =>
  fromValue(PaymentMethod, v, 'payment method');

export interface SaleEntryFields {
  category: RevenueCategory;
  description: string;
  entryDate: string;
  quantity: number | null;
  unit: FinanceUnit | null;
  unitPrice: number | null;
  totalAmount: number;
  dueDate: string | null;
  buyerId: string | null;
  counterparty: string | null;
  documentNumber: string | null;
}

/**
 * One sale is one revenue entry. Quantity and unit price are filled only where
 * they mean something: a single line copies its own; several lines in the same
 * unit show the summed quantity and the average price; mixed units leave both
 * empty (the lines themselves live in Sales).
 */
export function mapSaleToEntryFields(p: SaleChangedPayload): SaleEntryFields {
  if (p.lines.length === 0) throw new Error(`Sale ${p.saleId} has no lines`);
  const first = p.lines[0];
  const sameUnit = p.lines.every((l) => l.unit === first.unit);
  const quantity = sameUnit
    ? round3(p.lines.reduce((s, l) => s + l.quantity, 0))
    : null;
  const total = round2(p.totalAmount);

  const description =
    p.lines.length === 1
      ? first.description
      : `${first.description} +${p.lines.length - 1} more`;

  return {
    category: toRevenueCategory(p.category),
    description: description.slice(0, 150),
    entryDate: p.saleDate,
    quantity,
    unit: sameUnit ? toFinanceUnit(first.unit) : null,
    unitPrice:
      p.lines.length === 1
        ? round4(first.unitPrice)
        : quantity
          ? round4(total / quantity)
          : null,
    totalAmount: total,
    dueDate: p.dueDate,
    buyerId: p.buyerId,
    counterparty: p.buyerName,
    documentNumber: p.receiptNumber,
  };
}