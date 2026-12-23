import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { InventoryService } from '../../inventory/inventory.service';
import { InventoryEvents } from '../../inventory/events/inventory.events';
import type {
  ConsumptionRecordedPayload,
  ConsumptionVoidedPayload,
  AdjustmentRecordedPayload,
  PurchaseRecordedPayload,
  PurchaseVoidedPayload,
} from '../../inventory/events/inventory.events';
import { StockCategory, StockUnit } from '../../inventory/enums/stock.enums';
import { CostCategory } from '../enums/cost-category.enum';
import {
  CostEntryType,
  EntrySource,
  FinanceUnit,
  PaymentMethod,
} from '../enums/finance.enums';
import { FinanceService } from '../finance.service';

const CATEGORY_MAP: Record<StockCategory, CostCategory> = {
  [StockCategory.FEED]: CostCategory.FEED,
  [StockCategory.VACCINE]: CostCategory.VACCINE,
  [StockCategory.MEDICATION]: CostCategory.MEDICATION,
  [StockCategory.SUPPLEMENT]: CostCategory.SUPPLEMENT,
  [StockCategory.DISINFECTANT]: CostCategory.CLEANING,
  [StockCategory.LITTER]: CostCategory.LITTER,
  [StockCategory.PACKAGING]: CostCategory.PACKAGING,
  [StockCategory.FUEL]: CostCategory.FUEL,
  [StockCategory.CONSUMABLE]: CostCategory.OTHER,
  [StockCategory.EQUIPMENT]: CostCategory.REPAIRS,
};

const UNIT_MAP: Record<StockUnit, FinanceUnit> = {
  [StockUnit.KG]: FinanceUnit.KG,
  [StockUnit.LITRE]: FinanceUnit.LITRE,
  [StockUnit.DOSE]: FinanceUnit.DOSE,
  [StockUnit.BAG]: FinanceUnit.BAG,
  [StockUnit.UNIT]: FinanceUnit.UNIT,
  [StockUnit.BOTTLE]: FinanceUnit.UNIT,
  [StockUnit.VIAL]: FinanceUnit.UNIT,
  [StockUnit.PACKET]: FinanceUnit.UNIT,
  [StockUnit.Piece]: FinanceUnit.UNIT,
  [StockUnit.BOX]: FinanceUnit.UNIT,
  [StockUnit.ROLL]: FinanceUnit.UNIT,
  [StockUnit.OTHER]: FinanceUnit.UNIT,
};

/**
 * Turns inventory events into ledger entries.
 *
 *  purchase    -> STOCK_PURCHASE (payable; NOT an expense) [+ payment if paid at purchase]
 *  consumption -> STOCK_USAGE at lot cost (the expense), tagged with the flock
 *  write-off   -> STOCK_USAGE (a loss expense)
 *
 * Everything is idempotent per (farm, source, sourceId), so inventory's
 * replay sweep can safely re-send. Handlers never throw: a failure is logged,
 * the acknowledgement is withheld, and inventory replays the event later —
 * consumptions, write-offs AND purchases (a purchase's payable, and any
 * payment made with it, is acknowledged once both exist).
 */
@Injectable()
export class InventoryEventsListener {
  private readonly logger = new Logger(InventoryEventsListener.name);

  constructor(
    private readonly finance: FinanceService,
    private readonly inventory: InventoryService,
  ) {}

  @OnEvent(InventoryEvents.CONSUMPTION_RECORDED)
  async onConsumptionRecorded(p: ConsumptionRecordedPayload): Promise<void> {
    await this.safely('consumption', p.consumptionId, async () => {
      await this.finance.createSystemCost({
        farmId: p.farmId,
        entryType: CostEntryType.STOCK_USAGE,
        category: CATEGORY_MAP[p.category] ?? CostCategory.OTHER,
        description: `${p.itemName} used`,
        entryDate: p.consumptionDate,
        quantity: p.quantity,
        unit: UNIT_MAP[p.unit] ?? FinanceUnit.UNIT,
        totalAmount: p.totalCost,
        relatedFlockId: p.flockId,
        relatedInventoryItemId: p.itemId,
        sourceType: EntrySource.INVENTORY_CONSUMPTION,
        sourceId: p.consumptionId,
      });
      await this.inventory.acknowledgeFinance(
        'consumption_posted',
        p.consumptionId,
      );
    });
  }

  @OnEvent(InventoryEvents.CONSUMPTION_VOIDED)
  async onConsumptionVoided(p: ConsumptionVoidedPayload): Promise<void> {
    await this.safely('consumption void', p.consumptionId, async () => {
      await this.finance.voidSystemCost(
        p.farmId,
        EntrySource.INVENTORY_CONSUMPTION,
        p.consumptionId,
        'Inventory consumption was voided',
      );
      await this.inventory.acknowledgeFinance(
        'consumption_reversed',
        p.consumptionId,
      );
    });
  }

  /** Only stock removed (loss) has a cost. A recount surplus has no finance effect. */
  @OnEvent(InventoryEvents.ADJUSTMENT_RECORDED)
  async onAdjustmentRecorded(p: AdjustmentRecordedPayload): Promise<void> {
    if (p.quantityChange >= 0) return;
    await this.safely('adjustment', p.adjustmentId, async () => {
      await this.finance.createSystemCost({
        farmId: p.farmId,
        entryType: CostEntryType.STOCK_USAGE,
        category: CATEGORY_MAP[p.category] ?? CostCategory.OTHER,
        description: `${p.itemName} written off (${p.reason})`,
        entryDate: p.adjustmentDate,
        quantity: Math.abs(p.quantityChange),
        unit: UNIT_MAP[p.unit] ?? FinanceUnit.UNIT,
        totalAmount: p.totalCost,
        relatedInventoryItemId: p.itemId,
        sourceType: EntrySource.INVENTORY_WRITE_OFF,
        sourceId: p.adjustmentId,
      });
      await this.inventory.acknowledgeFinance(
        'adjustment_posted',
        p.adjustmentId,
      );
    });
  }

  @OnEvent(InventoryEvents.PURCHASE_RECORDED)
  async onPurchaseRecorded(p: PurchaseRecordedPayload): Promise<void> {
    await this.safely('purchase', p.purchaseId, async () => {
      const { entry } = await this.finance.createSystemCost({
        farmId: p.farmId,
        entryType: CostEntryType.STOCK_PURCHASE,
        category: CATEGORY_MAP[p.category] ?? CostCategory.OTHER,
        description: `${p.itemName} purchase`,
        entryDate: p.purchaseDate,
        quantity: p.baseQuantity,
        unit: UNIT_MAP[p.unit] ?? FinanceUnit.UNIT,
        totalAmount: p.totalCost,
        counterparty: p.supplier,
        documentNumber: p.invoiceNumber,
        dueDate: p.dueDate,
        relatedInventoryItemId: p.itemId,
        sourceType: EntrySource.INVENTORY_PURCHASE,
        sourceId: p.purchaseId,
      });

      // Paid at purchase: record the payment. The purchase id doubles as the
      // payment's clientRequestId, so a replay cannot pay twice.
      if (entry && p.payment && p.payment.amount > 0) {
        await this.finance.recordPayment(p.farmId, null, {
          costEntryId: entry.id,
          amount: Math.min(p.payment.amount, p.totalCost),
          paidDate: p.payment.paidDate ?? p.purchaseDate,
          method: p.payment.method as PaymentMethod,
          reference: p.payment.reference ?? undefined,
          clientRequestId: p.purchaseId,
        });
      }

      // Only reached when the payable (and payment, if any) were created:
      // otherwise the throw is caught by safely(), this stays unacknowledged
      // and inventory re-sends the purchase.
      await this.inventory.acknowledgeFinance('purchase_posted', p.purchaseId);
    });
  }

  /** Payments already made stay: that cash really left, even if the purchase is voided. */
  @OnEvent(InventoryEvents.PURCHASE_VOIDED)
  async onPurchaseVoided(p: PurchaseVoidedPayload): Promise<void> {
    await this.safely('purchase void', p.purchaseId, async () => {
      await this.finance.voidSystemCost(
        p.farmId,
        EntrySource.INVENTORY_PURCHASE,
        p.purchaseId,
        `Inventory purchase was voided: ${p.reason}`,
      );
      await this.inventory.acknowledgeFinance(
        'purchase_reversed',
        p.purchaseId,
      );
    });
  }

  private async safely(
    label: string,
    id: string,
    work: () => Promise<void>,
  ): Promise<void> {
    try {
      await work();
    } catch (err) {
      this.logger.error(
        `Failed to post inventory ${label} ${id} to Finance`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}
