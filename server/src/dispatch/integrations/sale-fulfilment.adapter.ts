import { Injectable, OnModuleInit } from '@nestjs/common';
import { SaleFulfilmentRegistry } from '../../sales/ports/sale-fulfilment.port';
import type { ActiveDispatch, SaleFulfilmentPort } from '../../sales/ports/sale-fulfilment.port';
import { DispatchFulfilmentService } from '../services/dispatch-fulfilment.service';

/**
 * Dispatch's answer to Sales' questions about deliveries. Registered with
 * Sales' registry when Dispatch boots, so Sales never imports Dispatch.
 */
@Injectable()
export class SaleFulfilmentAdapter implements SaleFulfilmentPort, OnModuleInit {
  constructor(
    private readonly fulfilment: DispatchFulfilmentService,
    private readonly registry: SaleFulfilmentRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  dispatchedBySale(farmId: string, saleIds: string[]): Promise<Map<string, Map<string, number>>> {
    return this.fulfilment.dispatchedBySale(farmId, saleIds);
  }

  activeDispatches(farmId: string, saleId: string): Promise<ActiveDispatch[]> {
    return this.fulfilment.activeDispatches(farmId, saleId);
  }
}
