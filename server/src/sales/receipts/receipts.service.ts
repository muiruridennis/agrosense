import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { existsSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';

import { Farm } from '../../farms/entities/farm.entity';
import { AcknowledgementsService } from '../acknowledgements/acknowledgements.service';
import { Buyer, Sale, SaleLine } from '../entities';
import { AckMethod } from '../enums/acknowledgement.enums';
import { SaleStatus } from '../enums/sale.enums';
import { SALE_SETTLEMENT_PORT } from '../ports/sale-settlement.port';
import type { SalePaymentView, SaleSettlementPort } from '../ports/sale-settlement.port';
import { round2 } from '../utils/sales.utils';
import { ReceiptData, ReceiptFonts, renderReceipt } from './receipt.renderer';

/**
 * Builds a sale receipt PDF on demand. Nothing is stored: the receipt is
 * regenerated from the sale (what was agreed) plus Finance's payments (what
 * was paid), so it always agrees with the books. Reading a receipt is read
 * only: the number was assigned when the sale was recorded.
 *
 * A receipt with a wrong balance is worse than none, so if Finance cannot
 * answer, no receipt is produced.
 *
 * Fonts: DejaVu Sans is bundled in ./assets so names with letters such as ĩ
 * and ũ print correctly. Move the receipts/assets folder from Finance along
 * with this service, and keep the nest-cli.json "assets" entry pointing at it.
 * Without the files it falls back to Helvetica and strips accents, which
 * alters those names, so that is logged as a warning.
 */
@Injectable()
export class ReceiptsService {
  private readonly logger = new Logger(ReceiptsService.name);
  private readonly fonts: ReceiptFonts | null;

  constructor(
    private readonly dataSource: DataSource,
    private readonly acks: AcknowledgementsService,
    @Inject(SALE_SETTLEMENT_PORT) private readonly settlement: SaleSettlementPort,
  ) {
    const regular = join(__dirname, 'assets', 'DejaVuSans.ttf');
    const bold = join(__dirname, 'assets', 'DejaVuSans-Bold.ttf');
    if (existsSync(regular) && existsSync(bold)) {
      this.fonts = { regular, bold };
    } else {
      this.fonts = null;
      this.logger.warn(
        'Receipt fonts not found next to the compiled service; falling back to Helvetica (accents will be dropped). Copy receipts/assets/*.ttf into the build output.',
      );
    }
  }

  async generate(
    farmId: string,
    saleId: string,
  ): Promise<{ filename: string; buffer: Buffer }> {
    const data = await this.buildData(farmId, saleId);
    const buffer = await renderReceipt(data, this.fonts);
    return { filename: `receipt-${data.receiptNumber}.pdf`, buffer };
  }

  private async buildData(farmId: string, saleId: string): Promise<ReceiptData> {
    const m = this.dataSource.manager;
    const sale = await m.findOne(Sale, { where: { id: saleId, farmId } });
    if (!sale) throw new NotFoundException('Sale not found');
    if (!sale.receiptNumber) {
      throw new ConflictException('This sale has no receipt number yet');
    }

    const [farm, buyer, lines, confirmed, payments] = await Promise.all([
      m.findOne(Farm, { where: { id: farmId } }),
      sale.buyerId ? m.findOne(Buyer, { where: { id: sale.buyerId, farmId } }) : null,
      m.find(SaleLine, { where: { saleId }, order: { position: 'ASC' } }),
      this.acks.latestConfirmed(farmId, saleId),
      this.payments(farmId, sale),
    ]);

    const totalPaid = round2(payments.reduce((s, p) => s + p.amount, 0));
    const voided = sale.status === SaleStatus.VOIDED;
    const buyerName = buyer?.name ?? 'Walk-in customer';

    let confirmation: ReceiptData['confirmation'] = { kind: 'none' };
    if (confirmed?.confirmedAt) {
      confirmation =
        confirmed.method === AckMethod.SMS_CODE
          ? {
              kind: 'sms_code',
              at: new Date(confirmed.confirmedAt),
              phone: confirmed.phoneNumber ?? buyer?.phoneNumber ?? '',
            }
          : { kind: 'manual', at: new Date(confirmed.confirmedAt), note: confirmed.note };
    }

    return {
      farmName: (farm as { name?: string } | null)?.name ?? 'Farm',
      receiptNumber: sale.receiptNumber,
      voided,
      voidReason: sale.voidReason,
      saleDate: sale.saleDate,
      dueDate: sale.dueDate,
      buyer: {
        name: buyerName,
        phone: buyer?.phoneNumber ?? null,
        location: buyer?.location ?? null,
      },
      lines: lines.map((l) => ({
        description: l.description,
        quantity: l.quantity,
        unit: l.unit,
        unitPrice: l.unitPrice,
        total: l.lineTotal,
      })),
      total: sale.totalAmount,
      payments: payments.map((p) => ({
        paidDate: p.paidDate,
        method: p.method,
        reference: p.reference,
        amount: p.amount,
      })),
      totalPaid,
      // A voided sale is owed nothing.
      balance: voided ? 0 : round2(sale.totalAmount - totalPaid),
      confirmation,
      generatedAt: new Date(),
    };
  }

  /**
   * Payments as Finance has them. A sale Finance has not posted yet (a second
   * or so after it was recorded) shows the payment made at the time of sale,
   * which Sales is still holding.
   */
  private async payments(farmId: string, sale: Sale): Promise<SalePaymentView[]> {
    try {
      const summary = (await this.settlement.summary(farmId, [sale.id])).get(sale.id);
      if (!summary) throw new Error('no summary');
      if (summary.status === 'pending') {
        const p = sale.pendingPayment;
        return p
          ? [
              {
                id: 'pending',
                paidDate: p.paidDate,
                method: p.method,
                reference: p.reference,
                amount: p.amount,
                notes: null,
                recordedBy: sale.recordedBy,
                voidedAt: null,
                voidReason: null,
              },
            ]
          : [];
      }
      return await this.settlement.listPayments(farmId, sale.id);
    } catch (err) {
      this.logger.warn(`Receipt for sale ${sale.id}: payments unavailable: ${String(err)}`);
      throw new ServiceUnavailableException(
        'Could not read this sale’s payments from Finance, so the receipt was not produced. Try again shortly.',
      );
    }
  }
}
