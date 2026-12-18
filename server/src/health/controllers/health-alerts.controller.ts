import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Body,
  ForbiddenException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { CurrentFarmActor } from '../../auth/decorators/current-farm-actor.decorator';
import type { HealthActor } from '../health-permissions';
import { HealthAlertsService } from '../services/health-alerts.service';
import { HealthEvaluationService } from '../services/health-evaluation.service';
import { AlertListQueryDto, DismissAlertDto } from '../dtos/health-alert.dto';
import { isManagerOrOwner } from '../health-permissions';

@Controller('farms/:farmId/health/alerts')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class HealthAlertsController {
  constructor(
    private readonly alerts: HealthAlertsService,
    private readonly evaluation: HealthEvaluationService,
  ) {}

  @Get()
  list(
    @Param('farmId') farmId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Query() query: AlertListQueryDto,
  ) {
    return this.alerts.list(farmId, actor, query);
  }

  @Get(':alertId')
  get(
    @Param('farmId') farmId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
    @CurrentFarmActor() actor: HealthActor,
  ) {
    return this.alerts.get(farmId, actor, alertId);
  }

  @Patch(':alertId/acknowledge')
  acknowledge(
    @Param('farmId') farmId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
    @CurrentFarmActor() actor: HealthActor,
  ) {
    return this.alerts.acknowledge(farmId, actor, alertId);
  }

  @Patch(':alertId/dismiss')
  dismiss(
    @Param('farmId') farmId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: DismissAlertDto,
  ) {
    return this.alerts.dismiss(farmId, actor, alertId, dto.reason);
  }

  /**
   * Manual re-evaluation of one flock — for validating rules in shadow
   * mode and for support. Owners/managers only. Converting an alert to an
   * incident is POST /farms/:farmId/health/incidents { fromAlertId }.
   */
  @Post('evaluate/:flockId')
  async evaluate(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @CurrentFarmActor() actor: HealthActor,
  ) {
    if (!isManagerOrOwner(actor)) {
      throw new ForbiddenException('Only owners and managers can run an evaluation');
    }
    await this.alerts.assertFlockInFarm(flockId, farmId);
    return this.evaluation.evaluateFlock(flockId);
  }
}