import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { CurrentFarmActor } from '../../auth/decorators/current-farm-actor.decorator';
import type { HealthActor } from '../health-permissions';
import { TreatmentsService } from '../services/treatments.service';
import {
  CompleteTreatmentDto,
  CreateTreatmentDto,
  DateQueryDto,
  StopTreatmentDto,
  TreatmentListQueryDto,
  UpdateTreatmentDto,
} from '../dtos/treatment.dto';

@Controller('farms/:farmId/health/treatments')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class TreatmentsController {
  constructor(private readonly treatments: TreatmentsService) {}

  @Post()
  create(
    @Param('farmId') farmId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: CreateTreatmentDto,
  ) {
    return this.treatments.create(farmId, actor, dto);
  }

  @Get()
  list(@Param('farmId') farmId: string, @Query() query: TreatmentListQueryDto) {
    return this.treatments.list(farmId, query);
  }

  // Declared BEFORE ':treatmentId' so "withdrawals" is never read as an id.
  @Get('withdrawals')
  withdrawals(@Param('farmId') farmId: string, @Query() query: DateQueryDto) {
    return this.treatments.getActiveWithdrawals(farmId, query.date);
  }

  @Get(':treatmentId')
  get(
    @Param('farmId') farmId: string,
    @Param('treatmentId', ParseUUIDPipe) treatmentId: string,
  ) {
    return this.treatments.get(farmId, treatmentId);
  }

  @Patch(':treatmentId')
  update(
    @Param('farmId') farmId: string,
    @Param('treatmentId', ParseUUIDPipe) treatmentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: UpdateTreatmentDto,
  ) {
    return this.treatments.update(farmId, actor, treatmentId, dto);
  }

  @Post(':treatmentId/complete')
  complete(
    @Param('farmId') farmId: string,
    @Param('treatmentId', ParseUUIDPipe) treatmentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: CompleteTreatmentDto,
  ) {
    return this.treatments.complete(farmId, actor, treatmentId, dto);
  }

  @Post(':treatmentId/stop')
  stop(
    @Param('farmId') farmId: string,
    @Param('treatmentId', ParseUUIDPipe) treatmentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: StopTreatmentDto,
  ) {
    return this.treatments.stop(farmId, actor, treatmentId, dto);
  }
}