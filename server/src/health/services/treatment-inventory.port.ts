import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { TreatmentCourse } from '../entities/treatment-course.entity';
import type { HealthActor } from '../health-permissions';

/**
 * INTEGRATION SEAM — treatment ↔ inventory.
 *
 * The real implementation will call InventoryService.syncConsumptionForSource
 * (idempotent per source) with a TREATMENT source type, so that medication
 * stock is deducted FEFO and the cost reaches Finance through the existing
 * outbox — which is why treatment cost is never entered separately.
 *
 * It needs a `TREATMENT` value in StockConsumptionSource (not seen yet).
 * Until then this no-op is bound, and `inventoryItemId` / `quantityUsed`
 * are stored on the treatment but not acted on.
 */
export const TREATMENT_INVENTORY_PORT = Symbol('TREATMENT_INVENTORY_PORT');

export interface TreatmentInventoryPort {
  syncConsumption(
    treatment: TreatmentCourse,
    actor: HealthActor,
    manager: EntityManager,
  ): Promise<void>;
  voidConsumption(treatmentId: string, manager: EntityManager): Promise<void>;
}

@Injectable()
export class NoopTreatmentInventory implements TreatmentInventoryPort {
  private readonly logger = new Logger(NoopTreatmentInventory.name);

  async syncConsumption(treatment: TreatmentCourse): Promise<void> {
    if (treatment.inventoryItemId) {
      this.logger.debug(
        `Treatment ${treatment.id} references inventory item ${treatment.inventoryItemId} but inventory is not wired yet`,
      );
    }
  }

  async voidConsumption(): Promise<void> {
    /* nothing to void until inventory is wired */
  }
}