import { Injectable } from '@nestjs/common';

import { FlockStatus } from '../../flock/enums';
import { Flock } from '../../flock/entities/flock.entity';
import { FlockRecord } from '../../flock-records/entities/flock-record.entity';
import { RecordStatus } from '../../flock-records/enums/record-status.enum';
import { FlockRecordsService } from '../../flock-records/flock-records.service';
import type { DailyPoint } from '../rules/health-rules';
import { addDays, toIsoDate } from '../utils/dates';

export interface FlockSnapshot {
  id: string;
  farmId: string;
  houseId: string;
  houseName: string;
  name: string | null;
  type: string;
  status: FlockStatus;
  currentCount: number;
  placementDate: string;
  ageAtPlacementWeeks: number;
}

/**
 * Health reads its flock context via the flock-records module API.
 * The records module owns Flock lookups and keeps the health module from
 * depending on the raw Flock repository.
 */
@Injectable()
export class FlockSignalReader {
  constructor(private readonly flockRecordsService: FlockRecordsService) {}

  async getFlockSnapshot(flockId: string): Promise<FlockSnapshot | null> {
    const flock = await this.flockRecordsService.getFlockForSignal(flockId);
    return flock ? this.toSnapshot(flock) : null;
  }

  toSnapshot(flock: Flock): FlockSnapshot {
    return {
      id: flock.id,
      farmId: flock.house.farmId,
      houseId: flock.house.id,
      houseName: flock.house.name,
      name: flock.name ?? null,
      type: String(flock.type),
      status: flock.status,
      currentCount: flock.currentCount,
      placementDate: toIsoDate(flock.placementDate),
      ageAtPlacementWeeks: flock.ageAtPlacementWeeks,
    };
  }

  /**
   * Flock-days built from SUBMITTED and APPROVED records only — never
   * drafts (not yet claimed) or flagged (data in question). Including
   * SUBMITTED is deliberate: an alert must not wait in a review queue.
   *
   * Population per day is ESTIMATED, because Flock only stores today's
   * currentCount and that excludes deaths in not-yet-approved records:
   *
   *   pop(day) = currentCount
   *            + Σ reductions of APPROVED records on/after `day`
   *              (they're already subtracted from currentCount)
   *            − Σ reductions of SUBMITTED records before `day`
   *              (real deaths currentCount hasn't absorbed yet)
   *
   * Good to a small error — enough for rules that compare a flock with
   * its own recent history rather than with an absolute standard.
   */
  async getDailyPoints(
    flock: FlockSnapshot,
    asOf: string,
    days: number,
  ): Promise<DailyPoint[]> {
    const from = addDays(asOf, -days);

    const records = await this.flockRecordsService.getRecordsForSignal(
      flock.id,
      from,
      asOf,
    );

    const reduction = (r: FlockRecord) => r.mortalityCount + r.cullingCount;
    const dated = records.map((r) => ({
      r,
      date: toIsoDate(r.recordDate),
    }));

    return dated.map(({ r, date }) => {
      const approvedOnOrAfter = dated
        .filter((x) => x.r.status === RecordStatus.APPROVED && x.date >= date)
        .reduce((sum, x) => sum + reduction(x.r), 0);
      const submittedBefore = dated
        .filter((x) => x.r.status === RecordStatus.SUBMITTED && x.date < date)
        .reduce((sum, x) => sum + reduction(x.r), 0);

      const egg = r.eggCollection;
      return {
        date,
        mortality: r.mortalityCount,
        culling: r.cullingCount,
        sick: r.sickCount,
        feedKg: Number(r.feedConsumedKg),
        waterLitres:
          r.waterConsumedLitres === null || r.waterConsumedLitres === undefined
            ? null
            : Number(r.waterConsumedLitres),
        eggs: egg
          ? egg.morningEggs + egg.afternoonEggs + egg.eveningEggs
          : null,
        population: Math.max(
          0,
          flock.currentCount + approvedOnOrAfter - submittedBefore,
        ),
        unreviewed: r.status === RecordStatus.SUBMITTED,
      };
    });
  }

  /** Which of these flocks have ANY record (any status) on `date`. */
  async getRecordedFlockIds(
    flockIds: string[],
    date: string,
  ): Promise<Set<string>> {
    const rows = await this.flockRecordsService.getRecordedFlocksForSignal(
      flockIds,
      date,
    );
    return new Set(rows.map((row) => row.flockId));
  }

  /** Cursor-paged active flocks for the nightly sweep (system job, all farms). */
  async listActiveFlockIds(
    afterId: string | null,
    limit: number,
  ): Promise<string[]> {
    return this.flockRecordsService.listActiveFlockIds(afterId, limit);
  }
}
