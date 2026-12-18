import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';

import { FlockService } from '../flock/flock.service';
import { TreatmentsService } from '../health/services/treatments.service';
import { SaleCategory } from '../sales/enums/sale.enums';
import { SaleFlockRegistry } from '../sales/ports/sale-flock.port';
import type { SaleFlockPort } from '../sales/ports/sale-flock.port';

/** Sale categories that are eggs, and those that are birds or meat. */
const EGG_CATEGORIES: ReadonlySet<SaleCategory> = new Set([SaleCategory.EGGS]);
const MEAT_CATEGORIES: ReadonlySet<SaleCategory> = new Set([
  SaleCategory.BROILERS,
  SaleCategory.LIVE_BIRDS,
  SaleCategory.BREEDING_STOCK,
  SaleCategory.CULLED_ANIMALS,
  SaleCategory.MEAT,
]);

/**
 * The only place Sales touches the Flock and Health modules (it replaces
 * Finance's WithdrawalGateway and the flock check Finance did for sales).
 * Registered with Sales' flock registry when this module boots, so the Sales
 * module itself imports neither.
 *
 * Selling eggs or meat from a flock still inside a drug withdrawal period is a
 * food-safety problem, so assertSellable is a hard block with no override. An
 * unresolved ("unknown") withdrawal blocks both, because nobody knows when it
 * ends. Other categories (manure, crops, milk...) are not checked.
 */
@Injectable()
export class SaleFlockAdapter implements SaleFlockPort, OnModuleInit {
  constructor(
    private readonly flocks: FlockService,
    private readonly treatments: TreatmentsService,
    private readonly registry: SaleFlockRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  /** Throws NotFound if the flock does not exist in this farm. */
  async assertFlockInFarm(farmId: string, flockId: string): Promise<void> {
    const flock = await this.flocks.getFlock(flockId, farmId);
    if (!flock) throw new NotFoundException('Flock not found in this farm');
  }

  async assertSellable(
    farmId: string,
    flockId: string,
    category: SaleCategory,
    onDate: string,
  ): Promise<void> {
    const isEggs = EGG_CATEGORIES.has(category);
    const isMeat = MEAT_CATEGORIES.has(category);
    if (!isEggs && !isMeat) return;

    const status = await this.treatments.getFlockWithdrawalStatus(farmId, flockId, onDate);
    if (!status) return;

    if (status.hasUnknownWithdrawal) {
      throw new BadRequestException(
        `${status.flockName} has a treatment with an unresolved withdrawal period. Confirm the withdrawal time with a vet before selling eggs or birds from this flock.`,
      );
    }
    if (isEggs && status.eggsBlockedUntil) {
      throw new BadRequestException(
        `Eggs from ${status.flockName} are under a withdrawal period until ${status.eggsBlockedUntil}. Do not sell them before it ends.`,
      );
    }
    if (isMeat && status.meatBlockedUntil) {
      throw new BadRequestException(
        `Birds and meat from ${status.flockName} are under a withdrawal period until ${status.meatBlockedUntil}. Do not sell them before it ends.`,
      );
    }
  }
}
