import { Injectable, NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { InventoryService } from '../../inventory/inventory.service';
import { StockConsumptionSource } from '../../inventory/enums/stock.enums';

export interface StockItemInfo {
  id: string;
  name: string;
  /** The item's tracking unit (kg, unit, ...). */
  unit: string;
  isActive: boolean;
  onHand: number;
}

export interface StockIssueLine {
  itemId: string;
  /** In the item's tracking unit. */
  quantity: number;
}

/**
 * The only place Dispatch touches Inventory. Dispatch is an Inventory
 * "consumption" with source DISPATCH and the dispatch id, which gives it, for
 * free, what Inventory already guarantees:
 *   - the per-item row lock, so two workers cannot issue the same stock;
 *   - allocation from the oldest or soonest-expiring lots, at exact cost;
 *   - idempotence per (item, source, dispatch), and an exact reversal.
 *
 * Both calls run INSIDE the caller's transaction. Inventory queues its events
 * on that transaction; call afterCommit() once it has committed.
 */
@Injectable()
export class StockGateway {
  constructor(private readonly inventory: InventoryService) {}

  /** Null if the item does not exist in this farm. */
  async describeItem(farmId: string, itemId: string): Promise<StockItemInfo | null> {
    try {
      const s = await this.inventory.getCurrentStock(farmId, itemId);
      return { id: s.itemId, name: s.itemName, unit: s.unit, isActive: s.isActive, onHand: s.quantityOnHand };
    } catch (err) {
      if (err instanceof NotFoundException) return null;
      throw err;
    }
  }

  /**
   * Takes the goods out of stock, all or nothing. Items are taken in id order
   * so concurrent dispatches always lock them in the same order. Throws
   * Inventory's own error (not enough unexpired stock...), which rolls back
   * the caller's transaction.
   */
  async issue(
    manager: EntityManager,
    input: {
      farmId: string;
      dispatchId: string;
      dispatchNumber: string;
      userId: string;
      /** Farm-local date the goods actually left. */
      date: string;
      lines: StockIssueLine[];
    },
  ): Promise<void> {
    const byItem = new Map<string, number>();
    for (const l of input.lines) byItem.set(l.itemId, (byItem.get(l.itemId) ?? 0) + l.quantity);
    for (const itemId of [...byItem.keys()].sort()) {
      await this.inventory.syncConsumptionForSource(
        {
          farmId: input.farmId,
          itemId,
          quantity: Math.round((byItem.get(itemId) as number) * 1000) / 1000,
          consumptionDate: input.date,
          userId: input.userId,
          sourceType: StockConsumptionSource.DISPATCH,
          sourceId: input.dispatchId,
          reason: `Dispatch ${input.dispatchNumber}`,
        },
        manager,
      );
    }
  }

  /** Puts everything this dispatch took back into the exact lots it came from. */
  async reverse(
    manager: EntityManager,
    input: { farmId: string; dispatchId: string; userId: string; reason: string },
  ): Promise<void> {
    await this.inventory.voidConsumptionsForSource(
      input.farmId,
      StockConsumptionSource.DISPATCH,
      input.dispatchId,
      input.userId,
      input.reason,
      manager,
    );
  }

  /** Publishes Inventory's queued events (stock changed, finance posting). Call after commit. */
  afterCommit(manager: EntityManager): Promise<void> {
    return this.inventory.flushEvents(manager);
  }
}
