// insight/insight.controller.ts

import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';

import { InsightService } from './insight.service';
import { ActOnInsightDto } from './dto/act-on-insight.dto';
import { ParseFingerprintPipe } from './pipes/parse-fingerprint.pipe';
import { ActingUser } from './insight.types';
import { FlockInsightsResponse, InsightDto } from './dto/insight.dto';
import { toFlockInsightsResponse, toInsightDto } from './dto/insight.mapper';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';

@Controller('farms/:farmId/flocks/:flockId/insights')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class InsightController {
  constructor(private readonly insightService: InsightService) {}

  @Get()
  async getInsights(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
  ): Promise<FlockInsightsResponse> {
    const evaluation = await this.insightService.getFlockEvaluation(
      flockId,
      farmId,
    );
    return toFlockInsightsResponse(flockId, evaluation);
  }

  @Patch(':insightId/acknowledge')
  async acknowledge(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('insightId', ParseFingerprintPipe) insightId: string,
    @Req() req: RequestWithUser,
    @Body() dto?: ActOnInsightDto,
  ): Promise<InsightDto> {
    return toInsightDto(
      await this.insightService.acknowledgeInsight(
        flockId,
        farmId,
        insightId,
        actorFrom(req),
        dto?.note,
      ),
    );
  }

  @Patch(':insightId/dismiss')
  async dismiss(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('insightId', ParseFingerprintPipe) insightId: string,
    @Req() req: RequestWithUser,
    @Body() dto?: ActOnInsightDto,
  ): Promise<InsightDto> {
    return toInsightDto(
      await this.insightService.dismissInsight(
        flockId,
        farmId,
        insightId,
        actorFrom(req),
        dto?.note,
      ),
    );
  }

  @Patch(':insightId/resolve')
  async resolve(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('insightId', ParseFingerprintPipe) insightId: string,
    @Req() req: RequestWithUser,
    @Body() dto?: ActOnInsightDto,
  ): Promise<InsightDto> {
    return toInsightDto(
      await this.insightService.resolveInsight(
        flockId,
        farmId,
        insightId,
        actorFrom(req),
        dto?.note,
      ),
    );
  }
  
}

/**
 * Reads the display name defensively: RequestWithUser's shape isn't
 * guaranteed to carry one. Adjust to your user model if it does.
 */
function actorFrom(req: RequestWithUser): ActingUser {
  const user = req.user as unknown as {
    id: string;
    fullName?: string;
    name?: string;
    firstName?: string;
    lastName?: string;
  };
  const composed = [user.firstName, user.lastName].filter(Boolean).join(' ');
  return {
    id: user.id,
    fullName: user.fullName ?? (composed || user.name) ?? null,
  };
}
