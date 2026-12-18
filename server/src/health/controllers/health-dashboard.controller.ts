import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { CurrentFarmActor } from '../../auth/decorators/current-farm-actor.decorator';
import type { HealthActor } from '../health-permissions';
import { HealthDashboardService } from '../services/health-dashboard.service';
import { DateQueryDto } from '../dtos/treatment.dto';

@Controller('farms/:farmId/health')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class HealthDashboardController {
  constructor(private readonly dashboard: HealthDashboardService) {}

  /** `date` is the farmer's local day (YYYY-MM-DD) — the client sends it. */
  @Get('overview')
  overview(
    @Param('farmId') farmId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Query() query: DateQueryDto,
  ) {
    return this.dashboard.getOverview(farmId, actor, query.date);
  }
}