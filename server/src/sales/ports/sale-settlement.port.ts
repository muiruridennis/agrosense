import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { SalePaymentMethod } from '../enums/sale.enums';

/** Injection token. Finance provides the implementation; Sales never imports Finance. */
export const SALE_SETTLEMENT_PORT = Symbol('SALE_SETTLEMENT_PORT');

/**
 * pending  Finance has not mirrored this sale yet (do not show "unpaid").
 * voided   the sale was voided; nothing is owed.
 */
export type SettlementStatus =
  | 'pending'
  | 'unpaid'
  | 'partial'
  | 'paid'
  | 'voided';

export interface SaleSettlementSummary {
  saleId: string;
  status: SettlementStatus;
  amountPaid: number;
  outstanding: number;
}

export interface SalePaymentView {
  id: string;
  paidDate: string; // YYYY-MM-DD
  method: SalePaymentMethod;
  reference: string | null;
  amount: number;
  notes: string | null;
  recordedBy: string | null;
  voidedAt: Date | null;
  voidReason: string | null;
}

export interface RecordSalePaymentInput {
  amount: number;
  paidDate: string;
  method: SalePaymentMethod;
  reference?: string;
  notes?: string;
  clientRequestId?: string;
}

/**
 * How Sales asks Finance about the money side of a sale. Sales owns the
 * commercial record; Finance owns payments, balances and cash.
 *
 * Contract for the Finance implementation:
 *  - summary() takes many ids so a sales list is one call, not one per row.
 *  - Money-changing calls (recordPayment, voidPayment) lock the Sale row
 *    BEFORE the revenue entry row. Sales voids take the Sale row lock first
 *    and then read summary(), so a void and a payment cannot both succeed:
 *    whichever lock is taken second sees the other's committed result.
 *  - recordPayment is synchronous and fails if Finance fails; a payment must
 *    never look recorded when it is not.
 */
export interface SaleSettlementPort {
  summary(
    farmId: string,
    saleIds: string[],
  ): Promise<Map<string, SaleSettlementSummary>>;

  listPayments(
    farmId: string,
    saleId: string,
    opts?: { includeVoided?: boolean },
  ): Promise<SalePaymentView[]>;

  recordPayment(
    farmId: string,
    userId: string,
    saleId: string,
    input: RecordSalePaymentInput,
  ): Promise<SalePaymentView>;

  voidPayment(
    farmId: string,
    userId: string,
    saleId: string,
    paymentId: string,
    reason: string,
  ): Promise<void>;
}

/**
 * Default until Finance's adapter is wired (step 4). It fails loudly on
 * purpose, like UnwiredBuyerSmsAdapter: guards that depend on payments
 * (editing a total, voiding) refuse to proceed rather than assume "nothing
 * was paid". Read-only screens treat a failure as "payment info unavailable".
 */
@Injectable()
export class UnwiredSaleSettlementAdapter implements SaleSettlementPort {
  private fail(): never {
    throw new ServiceUnavailableException(
      'Sales is not connected to Finance yet.',
    );
  }
  async summary(): Promise<Map<string, SaleSettlementSummary>> {
    return this.fail();
  }
  async listPayments(): Promise<SalePaymentView[]> {
    return this.fail();
  }
  async recordPayment(): Promise<SalePaymentView> {
    return this.fail();
  }
  async voidPayment(): Promise<void> {
    return this.fail();
  }
}

/**
 * What SalesService actually talks to. It starts out as the unwired adapter
 * and Finance registers its real implementation when it boots
 * (SaleSettlementAdapter.onModuleInit). This keeps Sales free of any import
 * of Finance and avoids a module cycle: Finance imports Sales, never the
 * other way round.
 */
@Injectable()
export class SaleSettlementRegistry implements SaleSettlementPort {
  private impl: SaleSettlementPort = new UnwiredSaleSettlementAdapter();

  register(impl: SaleSettlementPort): void {
    this.impl = impl;
  }

  summary(farmId: string, saleIds: string[]) {
    return this.impl.summary(farmId, saleIds);
  }
  listPayments(farmId: string, saleId: string, opts?: { includeVoided?: boolean }) {
    return this.impl.listPayments(farmId, saleId, opts);
  }
  recordPayment(farmId: string, userId: string, saleId: string, input: RecordSalePaymentInput) {
    return this.impl.recordPayment(farmId, userId, saleId, input);
  }
  voidPayment(farmId: string, userId: string, saleId: string, paymentId: string, reason: string) {
    return this.impl.voidPayment(farmId, userId, saleId, paymentId, reason);
  }
}
