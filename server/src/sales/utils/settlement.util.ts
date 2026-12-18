import type { Sale } from '../entities';
import type { SaleSettlementSummary } from '../ports/sale-settlement.port';
import { round2 } from './sales.utils';

/**
 * Until Finance has posted a new sale, its "paid now" amount lives on the
 * sale itself (pendingPayment). Every guard and every message that needs "how
 * much has been paid" goes through these two helpers so they agree.
 */
export function paidSoFar(
  sale: Pick<Sale, 'pendingPayment'>,
  summary: SaleSettlementSummary,
): number {
  return summary.status === 'pending'
    ? (sale.pendingPayment?.amount ?? 0)
    : summary.amountPaid;
}

export function outstandingOf(
  sale: Pick<Sale, 'pendingPayment' | 'totalAmount'>,
  summary: SaleSettlementSummary,
): number {
  return summary.status === 'pending'
    ? round2(Math.max(0, sale.totalAmount - paidSoFar(sale, summary)))
    : summary.outstanding;
}
