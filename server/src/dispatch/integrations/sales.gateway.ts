import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { SalesService } from '../../sales/sales.service';
import type { SaleForDispatch } from '../../sales/sales.service';

export type { SaleForDispatch };

/**
 * The only place Dispatch touches the Sales module (like FlockGateway for
 * Finance). Sales must not import Dispatch: it learns about deliveries through
 * SaleFulfilmentPort, which Dispatch registers when it boots.
 */
@Injectable()
export class SalesGateway {
  constructor(private readonly sales: SalesService) {}

  /** The sale and its lines, no lock. NotFound if it is not in this farm. */
  getSale(farmId: string, saleId: string): Promise<SaleForDispatch> {
    return this.sales.getSaleForDispatch(farmId, saleId);
  }

  /**
   * First lock in any transaction that releases goods for a sale. Serialises
   * dispatches of the same sale and sale voids. Refuses voided sales.
   */
  lockForDispatch(manager: EntityManager, farmId: string, saleId: string): Promise<SaleForDispatch> {
    return this.sales.lockSaleForDispatch(manager, farmId, saleId);
  }

  /** Same lock without refusing a voided sale (reversing a dispatch is always allowed). */
  lockRow(manager: EntityManager, farmId: string, saleId: string): Promise<void> {
    return this.sales.lockSaleRow(manager, farmId, saleId);
  }
}
