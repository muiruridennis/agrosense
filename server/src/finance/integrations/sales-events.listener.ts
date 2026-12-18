import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { SalesEvents } from '../../sales/events/sale.events';
import type { SaleChangedPayload } from '../../sales/events/sale.events';
import { SalesService } from '../../sales/sales.service';
import { FinanceService } from '../finance.service';

/**
 * Turns Sales events into ledger entries, the same way InventoryEventsListener
 * does for stock:
 *
 *   sale recorded / changed -> revenue entry (receivable until paid)
 *                              + the "paid now" payment, if any
 *   sale voided             -> revenue entry voided
 *
 * Idempotent per (farm, sale, revision), so Sales' replay sweep can safely
 * re-send. The handler never throws: a failure is logged, the acknowledgement
 * is withheld, and Sales replays the event later.
 *
 * The acknowledgement is sent AFTER Finance's transaction has committed.
 * acknowledgeFinancePosted updates the Sale row, and Finance must never touch
 * the Sale row while holding a revenue entry lock (payments take them in the
 * opposite order: Sale first, then entry).
 */
@Injectable()
export class SalesEventsListener {
  private readonly logger = new Logger(SalesEventsListener.name);

  constructor(
    private readonly finance: FinanceService,
    private readonly sales: SalesService,
  ) {}

  @OnEvent(SalesEvents.SALE_CHANGED)
  async onSaleChanged(p: SaleChangedPayload): Promise<void> {
    try {
      const result = await this.finance.applySaleChanged(p);
      if (result === 'conflict') {
        // Not acknowledged on purpose: it stays on the replay list, and the
        // audit log has the details. Needs a person to look at it.
        this.logger.error(
          `Sale ${p.saleId} revision ${p.revision} could not be applied to the ledger without breaking a money rule (see finance audit log)`,
        );
        return;
      }
      await this.sales.acknowledgeFinancePosted(p.saleId, p.revision);
    } catch (err) {
      this.logger.error(
        `Failed to post sale ${p.saleId} revision ${p.revision} to Finance`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}