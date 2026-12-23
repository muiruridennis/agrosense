import type {
  PaymentTerms,
  SaleCategory,
  SalePaymentMethod,
  SaleStatus,
  SaleUnit,
} from '../enums/sale.enums';

export const SalesEvents = {
  /** Emitted after every committed change to a sale, including void. */
  SALE_CHANGED: 'sales.sale.changed',
} as const;

export interface SaleChangedLine {
  id: string;
  position: number;
  description: string;
  stockItemId: string | null;
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  lineTotal: number;
}

/**
 * State-carrying event: the full current snapshot, not a delta. Finance
 * upserts its revenue entry by (sourceType = SALES_MODULE, sourceId = saleId)
 * and ignores any event whose revision is not newer than the one it already
 * applied, so replays and out-of-order delivery cannot regress state.
 *
 * After applying, Finance calls SalesService.acknowledgeFinancePosted(
 * saleId, revision), which advances Sale.financePostedRevision and clears
 * Sale.pendingPayment once the first revision is posted. The replay sweep
 * re-sends every sale where financePostedRevision < revision.
 */
export interface SaleChangedPayload {
  saleId: string;
  farmId: string;
  revision: number;
  status: SaleStatus;
  voidReason: string | null;

  receiptNumber: string | null;
  saleDate: string; // YYYY-MM-DD
  dueDate: string | null;
  category: SaleCategory;
  terms: PaymentTerms;

  buyerId: string | null;
  buyerName: string | null;

  totalAmount: number;
  lines: SaleChangedLine[];

  /** Present only until Finance has posted revision 1. */
  initialPayment: {
    method: SalePaymentMethod;
    amount: number;
    paidDate: string;
    reference: string | null;
  } | null;

  recordedBy: string | null;
}
