import { Injectable } from '@nestjs/common';

/** Injection token. The Dispatch module provides the real implementation. */
export const SALE_FULFILMENT_PORT = Symbol('SALE_FULFILMENT_PORT');

export interface ActiveDispatch {
  number: string;
  status: string;
}

/**
 * What Sales needs to know about deliveries, without importing Dispatch.
 *
 *  - dispatchedBySale: goods that have actually left, per sale line, in the
 *    SALE line's own unit (e.g. trays), for several sales at once.
 *  - activeDispatches: dispatch documents still pointing at the sale (draft,
 *    ready or dispatched). A sale with any of them cannot be voided.
 */
export interface SaleFulfilmentPort {
  dispatchedBySale(
    farmId: string,
    saleIds: string[],
  ): Promise<Map<string, Map<string, number>>>;
  activeDispatches(farmId: string, saleId: string): Promise<ActiveDispatch[]>;
}

/**
 * Default when the Dispatch module is not installed: nothing has been
 * dispatched, so there is nothing to protect. (Unlike the other ports this does
 * not fail closed: without Dispatch there are no deliveries to get wrong.)
 */
@Injectable()
export class NoDispatchFulfilmentAdapter implements SaleFulfilmentPort {
  async dispatchedBySale(): Promise<Map<string, Map<string, number>>> {
    return new Map();
  }
  async activeDispatches(): Promise<ActiveDispatch[]> {
    return [];
  }
}

/** Late-bound like the other registries: Dispatch registers itself on boot. */
@Injectable()
export class SaleFulfilmentRegistry implements SaleFulfilmentPort {
  private impl: SaleFulfilmentPort = new NoDispatchFulfilmentAdapter();

  register(impl: SaleFulfilmentPort): void {
    this.impl = impl;
  }
  dispatchedBySale(farmId: string, saleIds: string[]) {
    return this.impl.dispatchedBySale(farmId, saleIds);
  }
  activeDispatches(farmId: string, saleId: string) {
    return this.impl.activeDispatches(farmId, saleId);
  }
}
