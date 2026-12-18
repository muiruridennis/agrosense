import { Injectable, NotFoundException } from '@nestjs/common';
import { FlockService } from '../../flock/flock.service';
import { FlockRecordsService } from '../../flock-records/flock-records.service';

export interface FlockProduction {
  /** Lifetime, APPROVED records only. */
  eggsProduced: number;
  feedKgRecorded: number;
  approvedRecordCount: number;
}

/**
 * The only place Finance touches the flock modules. Two jobs:
 *  1. make sure a flock id belongs to the farm before it is attached to money;
 *  2. read lifetime production numbers for unit economics.
 * Flock modules must not import Finance (no cycle).
 */
@Injectable()
export class FlockGateway {
  constructor(
    private readonly flockService: FlockService,
    private readonly flockRecords: FlockRecordsService,
  ) {}

  /** Throws NotFound if the flock does not exist in this farm. */
  async assertFlockInFarm(flockId: string, farmId: string): Promise<void> {
    const flock = await this.flockService.getFlock(flockId, farmId);
    if (!flock) throw new NotFoundException('Flock not found in this farm');
  }

  async getProduction(flockId: string, farmId: string): Promise<FlockProduction> {
    const [eggs, cumulative] = await Promise.all([
      this.flockRecords.getEggStats(flockId, farmId),
      this.flockRecords.getCumulativeStats(flockId, farmId),
    ]);
    return {
      eggsProduced: eggs.totalEggs,
      feedKgRecorded: cumulative.totalFeedKg,
      approvedRecordCount: cumulative.recordCount,
    };
  }
}