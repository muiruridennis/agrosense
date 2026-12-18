
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';


import { DispatchService } from '../services/dispatch.service';

import { CreateDispatchDto } from '../dto/create-dispatch.dto';
import { UpdateDispatchDto } from '../dto/update-dispatch.dto';
import { CancelDispatchDto } from '../dto/cancel-dispatch.dto';

import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { FarmRoleGuard, RequiredRoles } from '../../auth/guards/roles.guard';
import { FarmMemberRole } from '../../farm-members/entities/farm-member.entity';
import type { RequestWithUser } from '../../auth/interfaces/request-with-user.interface';

@Controller('farms/:farmId/dispatches')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class DispatchController {
  constructor(
    private readonly dispatchService: DispatchService,
  ) {}

  // ---------------------------------------------------------------------------
  // CREATE DRAFT
  // ---------------------------------------------------------------------------

  @Post()
  async createDraft(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateDispatchDto,
  ) {
    return this.dispatchService.createDraft({
      ...dto,
      farmId,
      actorId: req.user.id,
    });
  }

  // ---------------------------------------------------------------------------
  // GET ONE
  // ---------------------------------------------------------------------------

  @Get(':dispatchId')
  async getById(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
  ) {
    return this.dispatchService.getById(
      farmId,
      dispatchId,
    );
  }

  // ---------------------------------------------------------------------------
  // UPDATE DRAFT
  // ---------------------------------------------------------------------------

  @Patch(':dispatchId')
  async updateDraft(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateDispatchDto,
  ) {
    return this.dispatchService.updateDraft(
      farmId,
      dispatchId,
      req.user.id,
      dto,
    );
  }

  // ---------------------------------------------------------------------------
  // MARK READY
  // ---------------------------------------------------------------------------

  @Post(':dispatchId/ready')
  @HttpCode(HttpStatus.OK)
  async markReady(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.dispatchService.markReady(
      farmId,
      dispatchId,
      req.user.id,
    );
  }

  // ---------------------------------------------------------------------------
  // AUTHORIZE
  // ---------------------------------------------------------------------------

  /**
   * OWNER and MANAGER approve a READY dispatch for physical release.
   * WORKER can prepare and submit a dispatch but cannot authorize it.
   */
  @Post(':dispatchId/authorize')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  async authorize(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.dispatchService.authorize(
      farmId,
      dispatchId,
      req.user.id,
    );
  }

  // ---------------------------------------------------------------------------
  // CANCEL
  // ---------------------------------------------------------------------------

  @Post(':dispatchId/cancel')
  @HttpCode(HttpStatus.OK)
  async cancel(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CancelDispatchDto,
  ) {
    return this.dispatchService.cancel({
      farmId,
      dispatchId,
      actorId: req.user.id,
      reason: dto.reason,
    });
  }
}
