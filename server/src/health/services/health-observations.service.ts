import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { FlockService } from '../../flock/flock.service';
import { FlockStatus } from '../../flock/enums';
import { FlockRecord } from '../../flock-records/entities/flock-record.entity';
import { FlockRecordsService } from '../../flock-records/flock-records.service';
import { HealthObservation } from '../entities/health-observation.entity';
import { MortalityBreakdownEntry } from '../entities/mortality-breakdown-entry.entity';
import { MortalityCause, SymptomTag } from '../enums/health.enums';
import { canEditObservation, HealthActor } from '../health-permissions';
import { UpsertHealthObservationDto } from '../dtos/upsert-health-observation.dto';

export interface HealthObservationResponse {
  exists: boolean;
  id: string | null;
  flockId: string;
  flockRecordId: string;
  symptomTags: SymptomTag[];
  behaviourNotes: string | null;
  photoUrls: string[];
  mortalityBreakdown: { cause: MortalityCause; count: number }[];
  /** The record's mortalityCount minus the broken-down causes. Never stored. */
  unknownCauseCount: number;
  /**
   * false when the daily record's mortalityCount was later edited BELOW the
   * breakdown total. flock-records doesn't know about observations, so this
   * is reported on read instead of blocking that edit.
   */
  consistent: boolean;
  updatedAt: Date | null;
}

@Injectable()
export class HealthObservationsService {
  constructor(
    @InjectRepository(HealthObservation)
    private readonly obsRepo: Repository<HealthObservation>,
    private readonly flockService: FlockService,
    private readonly flockRecordsService: FlockRecordsService,
    private readonly dataSource: DataSource,
  ) {}

  async getForRecord(
    farmId: string,
    flockId: string,
    recordId: string,
  ): Promise<HealthObservationResponse> {
    await this.flockService.getFlock(flockId, farmId); // farm scoping
    const record = await this.getRecord(flockId, recordId, farmId);

    const obs = await this.obsRepo.findOne({
      where: { flockRecordId: recordId, farmId },
      relations: { mortalityBreakdown: true },
    });
    return this.toResponse(obs, flockId, recordId, record.mortalityCount);
  }

  /**
   * PUT semantics per field — omitted = unchanged, [] = clear. Creates the
   * observation on first write. Idempotent: the same body twice is a no-op
   * the second time (unique on flockRecordId).
   */
  async upsert(
    farmId: string,
    flockId: string,
    recordId: string,
    actor: HealthActor,
    dto: UpsertHealthObservationDto,
  ): Promise<HealthObservationResponse> {
    const flock = await this.flockService.getFlock(flockId, farmId);
    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException(
        'A closed flock cannot receive health observations',
      );
    }

    const record = await this.getRecord(flockId, recordId, farmId);
    if (!canEditObservation(record, actor)) {
      throw new ForbiddenException(
        'You cannot edit health observations on this record',
      );
    }

    if (dto.mortalityBreakdown) {
      this.validateBreakdown(dto.mortalityBreakdown, record.mortalityCount);
    }

    await this.dataSource.transaction(async (manager) => {
      const obsRepo = manager.getRepository(HealthObservation);
      let obs = await obsRepo.findOne({ where: { flockRecordId: recordId } });

      if (!obs) {
        obs = obsRepo.create({
          farmId,
          flockId,
          flockRecordId: recordId,
          symptomTags: [],
          photoUrls: [],
          behaviourNotes: null,
          updatedById: actor.id,
        });
      }

      if (dto.symptomTags !== undefined) obs.symptomTags = dto.symptomTags;
      if (dto.photoUrls !== undefined) obs.photoUrls = dto.photoUrls;
      if (dto.behaviourNotes !== undefined) {
        obs.behaviourNotes = dto.behaviourNotes.trim() || null;
      }
      obs.updatedById = actor.id;
      const saved = await obsRepo.save(obs);

      if (dto.mortalityBreakdown !== undefined) {
        const entryRepo = manager.getRepository(MortalityBreakdownEntry);
        await entryRepo.delete({ observationId: saved.id });
        if (dto.mortalityBreakdown.length) {
          await entryRepo.insert(
            dto.mortalityBreakdown.map((e) => ({
              observationId: saved.id,
              cause: e.cause,
              count: e.count,
            })),
          );
        }
      }
    });

    return this.getForRecord(farmId, flockId, recordId);
  }

  // ═══════════════════════════════════════════════════════════════════════

  private validateBreakdown(
    items: { cause: MortalityCause; count: number }[],
    mortalityCount: number,
  ): void {
    const causes = new Set<MortalityCause>();
    let sum = 0;
    for (const item of items) {
      if (causes.has(item.cause)) {
        throw new BadRequestException(
          `Cause "${item.cause}" is listed more than once`,
        );
      }
      causes.add(item.cause);
      sum += item.count;
    }
    if (sum > mortalityCount) {
      throw new BadRequestException(
        `Causes add up to ${sum} deaths but this record only has ${mortalityCount}. ` +
          `Leave deaths with an unknown cause out — they're counted as unknown automatically.`,
      );
    }
  }

  private async getRecord(flockId: string, recordId: string, farmId: string) {
    const record = await this.flockRecordsService.getRecord(
      recordId,
      flockId,
      farmId,
    );
    if (!record)
      throw new NotFoundException(`Flock record ${recordId} not found`);
    return record;
  }

  private toResponse(
    obs: HealthObservation | null,
    flockId: string,
    recordId: string,
    mortalityCount: number,
  ): HealthObservationResponse {
    const breakdown = (obs?.mortalityBreakdown ?? []).map((e) => ({
      cause: e.cause,
      count: e.count,
    }));
    const sum = breakdown.reduce((a, e) => a + e.count, 0);

    return {
      exists: !!obs,
      id: obs?.id ?? null,
      flockId,
      flockRecordId: recordId,
      symptomTags: obs?.symptomTags ?? [],
      behaviourNotes: obs?.behaviourNotes ?? null,
      photoUrls: obs?.photoUrls ?? [],
      mortalityBreakdown: breakdown,
      unknownCauseCount: Math.max(0, mortalityCount - sum),
      consistent: sum <= mortalityCount,
      updatedAt: obs?.updatedAt ?? null,
    };
  }
}
