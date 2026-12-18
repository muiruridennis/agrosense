// insight/insight-actions.service.ts

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import {
  ActingUser,
  InsightSeverity,
  InsightStatus,
} from './insight.types';
import { InsightAction } from './entities/insight-actions.entity';

export interface RecordActionInput {
  farmId: string;
  flockId: string | null;
  fingerprint: string;
  status: Exclude<InsightStatus, InsightStatus.ACTIVE>;
  /** Severity of the insight as the user saw it. */
  severity: InsightSeverity;
  actor: ActingUser;
  note?: string | null;
}

@Injectable()
export class InsightActionsService {
  constructor(
    @InjectRepository(InsightAction)
    private readonly repo: Repository<InsightAction>,
  ) {}

  async findByFingerprints(
    farmId: string,
    fingerprints: string[],
  ): Promise<Map<string, InsightAction>> {
    if (!fingerprints.length) return new Map();

    const rows = await this.repo.find({
      where: { farmId, fingerprint: In(fingerprints) },
    });

    return new Map(rows.map((r) => [r.fingerprint, r]));
  }

  /**
   * Atomic upsert on (farmId, fingerprint). Safe under concurrent
   * requests (a find-then-save would race against the unique constraint).
   */
  async record(input: RecordActionInput): Promise<InsightAction> {
    await this.repo.upsert(
      {
        farmId: input.farmId,
        flockId: input.flockId,
        fingerprint: input.fingerprint,
        status: input.status,
        severityAtAction: input.severity,
        actedById: input.actor.id,
        actedByName: input.actor.fullName,
        note: input.note ?? null,
        actedAt: new Date(),
      },
      { conflictPaths: ['farmId', 'fingerprint'] },
    );

    return this.repo.findOneByOrFail({
      farmId: input.farmId,
      fingerprint: input.fingerprint,
    });
  }
}