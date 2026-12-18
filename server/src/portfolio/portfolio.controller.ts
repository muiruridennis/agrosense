import {
  Controller,
  Get,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { PortfolioAnalyticsService } from './portfolio.analytics.service';
import { PortfolioService } from './portfolio.service';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import { CurrentFarmMember } from '../auth/decorators/current-farm-member.decorator';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import type { FarmMember } from '../farm-members/entities/farm-member.entity';
import type {
  FarmOverview,
  PortfolioAttentionItem,
} from './types/portfolio.internal.types';
import type {
  DashboardAnalytics,
  FlockBreakdownResponse,
  PortfolioResponse,
} from './types/portfolio.types';

/**
 * JwtAuthenticationGuard runs first (class level). Routes scoped to ONE farm
 * add FarmAccessGuard, which verifies membership once per request and
 * answers 400 for a malformed farmId and 403 for a non-member.
 */
@UseGuards(JwtAuthenticationGuard)
@Controller()
export class PortfolioController {
  constructor(
    private readonly portfolioService: PortfolioService,
    private readonly analyticsService: PortfolioAnalyticsService,
  ) {}

  /**
   * Unified dashboard — portfolio (all farms) or single-farm scope.
   *
   * Not guarded by FarmAccessGuard on purpose: without `farmId` there is no
   * single farm to verify, and the service needs every farm the user can see
   * with their role on each. With `farmId` the service enforces access itself.
   *
   * Replaces /portfolio/summary going forward. Both routes call the same
   * handler; the old route is kept so existing links keep working.
   */
  @Get('dashboard/summary')
  async getDashboardSummary(
    @Req() req: RequestWithUser,
    @Query('farmId', new ParseUUIDPipe({ optional: true })) farmId?: string,
    @Query('range') range?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<PortfolioResponse> {
    // range/from/to are optional and only steer the finance figures. Without
    // them the summary behaves exactly as before (month to date).
    return this.portfolioService.getSummary(req.user.id, farmId, {
      range,
      from,
      to,
    });
  }

  /**
   * Production, mortality and feed for a chosen period, compared with the
   * period before it.
   *
   *   range   today | 7d | 30d | mtd | custom   (default 7d)
   *   from/to YYYY-MM-DD, only with range=custom (at most 90 days)
   *   farmId  optional: one farm instead of every farm the user can see
   *   flockId optional: one flock (must belong to a farm the user can see)
   *
   * Access is checked in the service, like the summary: with no farmId there
   * is no single farm for FarmAccessGuard to verify.
   */
  @Get('dashboard/analytics')
  async getAnalytics(
    @Req() req: RequestWithUser,
    @Query('range') range?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('farmId', new ParseUUIDPipe({ optional: true })) farmId?: string,
    @Query('flockId', new ParseUUIDPipe({ optional: true })) flockId?: string,
  ): Promise<DashboardAnalytics> {
    return this.analyticsService.getAnalytics(req.user.id, {
      range,
      from,
      to,
      farmId,
      flockId,
    });
  }

  /** @deprecated — use /dashboard/summary?farmId=. Kept for existing clients. */
  @UseGuards(FarmAccessGuard)
  @Get('dashboard/farms/:farmId')
  async getFarmOverview(
    @CurrentFarmMember() member: FarmMember,
  ): Promise<FarmOverview> {
    return this.portfolioService.getFarmOverview(member);
  }

  /** @deprecated — use /dashboard/summary?farmId=. Kept for existing clients. */
  @UseGuards(FarmAccessGuard)
  @Get('dashboard/farms/:farmId/attention')
  async getFarmAttention(
    @CurrentFarmMember() member: FarmMember,
  ): Promise<PortfolioAttentionItem[]> {
    return this.portfolioService.getFarmAttention(member.farmId);
  }

  @UseGuards(FarmAccessGuard)
  @Get('dashboard/farms/:farmId/flocks')
  async getFlockBreakdown(
    @CurrentFarmMember() member: FarmMember,
  ): Promise<FlockBreakdownResponse> {
    return this.portfolioService.getFlockBreakdown(member);
  }
}