import { BadRequestException, Injectable } from '@nestjs/common';
import { TreatmentsService } from '../../health/services/treatments.service';
import { RevenueCategory } from '../enums/revenue-category.enum';

/** Revenue categories that are eggs, and those that are birds or meat. */
const EGG_CATEGORIES: ReadonlySet<RevenueCategory> = new Set([
  RevenueCategory.EGGS,
]);
const MEAT_CATEGORIES: ReadonlySet<RevenueCategory> = new Set([
  RevenueCategory.BROILERS,
  RevenueCategory.LIVE_BIRDS,
  RevenueCategory.BREEDING_STOCK,
  RevenueCategory.CULLED_ANIMALS,
  RevenueCategory.MEAT,
]);

/**
 * The only place Finance touches the Health module, mirroring FlockGateway.
 * Health must not import Finance (no cycle).
 *
 * Selling eggs or meat from a flock still inside a drug withdrawal period is a
 * food-safety problem, so this is a hard block with no override. An unresolved
 * ("unknown") withdrawal blocks both, because nobody knows when it ends.
 */
@Injectable()
export class WithdrawalGateway {
  constructor(private readonly treatments: TreatmentsService) {}

  async assertSellable(
    farmId: string,
    flockId: string,
    category: RevenueCategory,
    onDate: string,
  ): Promise<void> {
    const isEggs = EGG_CATEGORIES.has(category);
    const isMeat = MEAT_CATEGORIES.has(category);
    if (!isEggs && !isMeat) return;

    const status = await this.treatments.getFlockWithdrawalStatus(
      farmId,
      flockId,
      onDate,
    );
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