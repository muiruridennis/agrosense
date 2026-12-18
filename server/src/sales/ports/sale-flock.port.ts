import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { SaleCategory } from '../enums/sale.enums';

/** Injection token. The SalesIntegrationsModule provides the real implementation. */
export const SALE_FLOCK_PORT = Symbol('SALE_FLOCK_PORT');

/**
 * What Sales needs to know about flocks, without importing the Flock or Health
 * modules. Only used when a sale is linked to a flock.
 *
 *  - assertFlockInFarm: the flock exists in this farm (NotFound otherwise).
 *  - assertSellable: food safety. Selling eggs or meat from a flock still inside
 *    a drug withdrawal period is a hard block with no override; an unresolved
 *    ("unknown") withdrawal blocks both, because nobody knows when it ends.
 */
export interface SaleFlockPort {
  assertFlockInFarm(farmId: string, flockId: string): Promise<void>;
  assertSellable(
    farmId: string,
    flockId: string,
    category: SaleCategory,
    onDate: string,
  ): Promise<void>;
}

/**
 * Default until the integration module is imported. It fails loudly, and
 * closed: a sale linked to a flock is refused rather than waved through
 * without the food-safety check.
 */
@Injectable()
export class UnwiredSaleFlockAdapter implements SaleFlockPort {
  private fail(): never {
    throw new ServiceUnavailableException(
      'Flock checks are not connected, so a sale cannot be linked to a flock right now.',
    );
  }
  async assertFlockInFarm(): Promise<void> {
    return this.fail();
  }
  async assertSellable(): Promise<void> {
    return this.fail();
  }
}

/** Same late-binding trick as SaleSettlementRegistry: Sales never imports the module that fills it. */
@Injectable()
export class SaleFlockRegistry implements SaleFlockPort {
  private impl: SaleFlockPort = new UnwiredSaleFlockAdapter();

  register(impl: SaleFlockPort): void {
    this.impl = impl;
  }
  assertFlockInFarm(farmId: string, flockId: string) {
    return this.impl.assertFlockInFarm(farmId, flockId);
  }
  assertSellable(farmId: string, flockId: string, category: SaleCategory, onDate: string) {
    return this.impl.assertSellable(farmId, flockId, category, onDate);
  }
}
