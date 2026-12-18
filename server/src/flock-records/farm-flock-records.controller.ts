import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';

import { FlockRecordsService } from './flock-records.service';
import {
  FarmFlockRecordsQueryDto,
  MissingRecordsQueryDto,
} from './dto/flock-records-query.dto';
import {
  FarmFlockRecordListResponseDto,
  MissingRecordsResponseDto,
} from './dto/farm-flock-records-response.dto';
import { toFarmFlockRecordResponse } from './flock-records.mapper';

import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import { CurrentFarmActor } from '../auth/decorators/current-farm-actor.decorator';
import type { RecordActor } from './record-permissions';

/**
 * Farm-wide, read-only view over every flock's daily records.
 *
 *   GET /farms/:farmId/flock-records
 *       ?status=submitted&flockId=…&houseId=…&createdById=…
 *       &from=2026-10-01&to=2026-10-31&page=1&limit=25&order=desc
 *
 *   GET /farms/:farmId/flock-records/missing?date=2026-10-28
 *       Active flocks that have NO record for that date (any status).
 *       `date` is required — the client knows the farmer's local day.
 *
 * Everything about writing a record stays on the nested
 * /farms/:farmId/flocks/:flockId/records routes — those need a flock to
 * validate against, a list doesn't. The manager's "needs review" queue
 * across the whole farm is just `?status=submitted`.
 */
@Controller('farms/:farmId/flock-records')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class FarmFlockRecordsController {
  constructor(private readonly flockRecordsService: FlockRecordsService) {}

  @Get()
  async findAll(
    @Param('farmId') farmId: string,
    @CurrentFarmActor() actor: RecordActor,
    @Query() query: FarmFlockRecordsQueryDto,
  ): Promise<FarmFlockRecordListResponseDto> {
    const { records, meta, statusCounts } =
      await this.flockRecordsService.getFarmRecords(farmId, query);

    return {
      data: records.map((record) => toFarmFlockRecordResponse(record, actor)),
      meta,
      statusCounts,
    };
  }

  @Get('missing')
  async findMissing(
    @Param('farmId') farmId: string,
    @Query() query: MissingRecordsQueryDto,
  ): Promise<MissingRecordsResponseDto> {
    return this.flockRecordsService.getMissingRecords(farmId, query.date);
  }
}
