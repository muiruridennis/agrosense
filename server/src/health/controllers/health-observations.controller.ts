import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { CurrentFarmActor } from '../../auth/decorators/current-farm-actor.decorator';
import type { HealthActor } from '../health-permissions';
import { HealthObservationsService } from '../services/health-observations.service';
import { UpsertHealthObservationDto } from '../dtos/upsert-health-observation.dto';

/**
 * Shares the /records prefix with FlockRecordsController on purpose: a
 * health observation IS part of that day's record. Different suffix, so
 * no route collides.
 */
@Controller(
  'farms/:farmId/flocks/:flockId/records/:recordId/health-observation',
)
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class HealthObservationsController {
  constructor(private readonly observations: HealthObservationsService) {}

  @Get()
  get(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
  ) {
    return this.observations.getForRecord(farmId, flockId, recordId);
  }

  @Put()
  upsert(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: UpsertHealthObservationDto,
  ) {
    return this.observations.upsert(farmId, flockId, recordId, actor, dto);
  }
}
