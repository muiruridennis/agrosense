import { ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { DataSource, In, IsNull } from 'typeorm';

import { SaleSettlementRegistry } from '../../sales/ports/sale-settlement.port';
import type {
  RecordSalePaymentInput,
  SalePaymentView,
  SaleSettlementPort,
  SaleSettlementSummary,
  SettlementStatus,
} from '../../sales/ports/sale-settlement.port';
import type { SalePaymentMethod } from '../../sales/enums/sale.enums';
import { FinancePayment, RevenueEntry } from '../entities';
import { EntrySource } from '../enums/finance.enums';
import type { RecordPaymentDto } from '../dtos/finance.dto';
import { FinanceService } from '../finance.service';
import { round2 } from '../utils/finance.utils';
import { toPaymentMethod } from './sale-mapping';

/**
 * Finance's answer to "what has been paid on this sale?", and the way Sales
 * records and voids payments. Registered with Sales' registry when Finance
 * boots, so Sales never imports Finance.
 *
 * Payments go through FinanceService.recordPayment / voidPayment, which take
 * the Sale row lock before the revenue entry lock for sale-backed entries.
 * That is what makes a void and a payment unable to both succeed.
 */
@Injectable()
export class SaleSettlementAdapter implements SaleSettlementPort, OnModuleInit {
  constructor(
    private readonly dataSource: DataSource,
    private readonly finance: FinanceService,
    private readonly registry: SaleSettlementRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async summary(
    farmId: string,
    saleIds: string[],
  ): Promise<Map<string, SaleSettlementSummary>> {
    const out = new Map<string, SaleSettlementSummary>();
    if (saleIds.length === 0) return out;
    const entries = await this.dataSource.getRepository(RevenueEntry).find({
      where: { farmId, sourceType: EntrySource.SALES_MODULE, sourceId: In(saleIds) },
    });
    const bySale = new Map(entries.map((e) => [e.sourceId as string, e]));
    for (const id of saleIds) {
      const e = bySale.get(id);
      if (!e) {
        // Finance has not mirrored this sale yet: say so, never "unpaid".
        out.set(id, { saleId: id, status: 'pending', amountPaid: 0, outstanding: 0 });
        continue;
      }
      const outstanding = e.voidedAt ? 0 : round2(Math.max(0, e.totalAmount - e.amountPaid));
      const status: SettlementStatus = e.voidedAt
        ? 'voided'
        : outstanding <= 0
          ? 'paid'
          : e.amountPaid > 0
            ? 'partial'
            : 'unpaid';
      out.set(id, { saleId: id, status, amountPaid: e.amountPaid, outstanding });
    }
    return out;
  }

  async listPayments(
    farmId: string,
    saleId: string,
    opts: { includeVoided?: boolean } = {},
  ): Promise<SalePaymentView[]> {
    const entry = await this.entryFor(farmId, saleId);
    if (!entry) return [];
    const payments = await this.dataSource.getRepository(FinancePayment).find({
      where: {
        farmId,
        revenueEntryId: entry.id,
        ...(opts.includeVoided ? {} : { voidedAt: IsNull() }),
      },
      order: { paidDate: 'ASC', createdAt: 'ASC' },
    });
    return payments.map((p) => this.toView(p));
  }

  async recordPayment(
    farmId: string,
    userId: string,
    saleId: string,
    input: RecordSalePaymentInput,
  ): Promise<SalePaymentView> {
    const entry = await this.entryFor(farmId, saleId);
    if (!entry) {
      throw new ConflictException(
        'This sale has not reached Finance yet. Try again in a moment.',
      );
    }
    if (entry.voidedAt) {
      throw new ConflictException('This sale is voided and cannot be paid');
    }
    const dto = {
      revenueEntryId: entry.id,
      amount: input.amount,
      paidDate: input.paidDate,
      method: toPaymentMethod(input.method),
      reference: input.reference,
      notes: input.notes,
      clientRequestId: input.clientRequestId,
    } as RecordPaymentDto;
    const { payment } = await this.finance.recordPayment(farmId, userId, dto);
    return this.toView(payment);
  }

  async voidPayment(
    farmId: string,
    userId: string,
    saleId: string,
    paymentId: string,
    reason: string,
  ): Promise<void> {
    const entry = await this.entryFor(farmId, saleId);
    const payment = await this.dataSource
      .getRepository(FinancePayment)
      .findOne({ where: { id: paymentId, farmId } });
    // A payment is only reachable through the sale it belongs to.
    if (!entry || !payment || payment.revenueEntryId !== entry.id) {
      throw new NotFoundException('Payment not found for this sale');
    }
    await this.finance.voidPayment(farmId, userId, paymentId, reason);
  }

  private entryFor(farmId: string, saleId: string): Promise<RevenueEntry | null> {
    return this.dataSource.getRepository(RevenueEntry).findOne({
      where: { farmId, sourceType: EntrySource.SALES_MODULE, sourceId: saleId },
    });
  }

  private toView(p: FinancePayment): SalePaymentView {
    return {
      id: p.id,
      paidDate: p.paidDate,
      method: p.method as unknown as SalePaymentMethod,
      reference: p.reference,
      amount: p.amount,
      notes: p.notes,
      recordedBy: p.recordedBy,
      voidedAt: p.voidedAt,
      voidReason: p.voidReason,
    };
  }
}
