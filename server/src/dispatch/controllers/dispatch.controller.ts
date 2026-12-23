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
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmRoleGuard, RequiredRoles } from '../../auth/guards/roles.guard';
import type { RequestWithUser } from '../../auth/interfaces/request-with-user.interface';
import { FarmMemberRole } from '../../farm-members/entities/farm-member.entity';
import { CancelDispatchDto } from '../dto/cancel-dispatch.dto';
import { CreateDispatchDto } from '../dto/create-dispatch.dto';
import { ConfirmReceiptDto, DisputeReceiptDto } from '../dto/receipt.dto';
import { UpdateDispatchDto } from '../dto/update-dispatch.dto';
import { DispatchPurpose, DispatchStatus } from '../enums/dispatch.enums';
import { DispatchService } from '../services/dispatch.service';
import { checkedDate, parseEnumParam, parseIntParam, parseUuidParam } from '../utils/dispatch.utils';

const { WORKER, MANAGER, OWNER } = FarmMemberRole;

type Q = Record<string, string | undefined>;

/**
 * Role model:
 *  - Any farm member can read dispatches.
 *  - WORKER and up prepare, edit, mark ready, release, cancel and record receipt.
 *  - MANAGER/OWNER only: authorize (non-sale purposes, over-delivery), void a
 *    released dispatch, and read the audit history.
 */
@Controller('farms/:farmId/dispatches')
@UseGuards(JwtAuthenticationGuard)
export class DispatchController {
  constructor(private readonly dispatches: DispatchService) {}

  /** Prepare a dispatch (draft). Sale lines send saleLineId + saleQuantity; others send stockItemId + quantity. */
  @Post()
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  createDraft(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateDispatchDto,
  ) {
    return this.dispatches.createDraft({ ...dto, farmId, actorId: req.user.id });
  }

  /** ?status&purpose&saleId&from&to&search&limit&offset */
  @Get()
  @UseGuards(FarmAccessGuard)
  list(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.dispatches.list(farmId, {
      status: parseEnumParam<DispatchStatus>(q.status, 'status', Object.values(DispatchStatus)),
      purpose: parseEnumParam<DispatchPurpose>(q.purpose, 'purpose', Object.values(DispatchPurpose)),
      saleId: parseUuidParam(q.saleId, 'saleId'),
      from: q.from ? checkedDate(q.from, 'from') : undefined,
      to: q.to ? checkedDate(q.to, 'to') : undefined,
      search: q.search?.trim() || undefined,
      limit: parseIntParam(q.limit, 'limit', 50, 1, 200),
      offset: parseIntParam(q.offset, 'offset', 0, 0, 1_000_000),
    });
  }

  /** A READY dispatch also returns an advisory stock check. */
  @Get(':dispatchId')
  @UseGuards(FarmAccessGuard)
  getById(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
  ) {
    return this.dispatches.getById(farmId, dispatchId);
  }

  @Get(':dispatchId/history')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(MANAGER, OWNER)
  history(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
  ) {
    return this.dispatches.history(farmId, dispatchId);
  }

  @Patch(':dispatchId')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  updateDraft(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateDispatchDto,
  ) {
    return this.dispatches.updateDraft(farmId, dispatchId, req.user.id, dto);
  }

  @Post(':dispatchId/ready')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  markReady(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.dispatches.markReady(farmId, dispatchId, req.user.id);
  }

  /** A manager approves a dispatch that needs it. */
  @Post(':dispatchId/authorize')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(MANAGER, OWNER)
  authorize(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.dispatches.authorize(farmId, dispatchId, req.user.id);
  }

  /** The goods leave: stock is issued from Inventory in the same transaction. Safe to retry. */
  @Post(':dispatchId/dispatch')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  release(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.dispatches.dispatch(farmId, dispatchId, req.user.id);
  }

  /** Before release only. */
  @Post(':dispatchId/cancel')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  cancel(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CancelDispatchDto,
  ) {
    return this.dispatches.cancel({ farmId, dispatchId, actorId: req.user.id, reason: dto.reason });
  }

  /** After release: reverses the dispatch and restores the stock to its lots. */
  @Post(':dispatchId/void')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(MANAGER, OWNER)
  voidDispatch(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CancelDispatchDto,
  ) {
    return this.dispatches.void({ farmId, dispatchId, actorId: req.user.id, reason: dto.reason });
  }

  @Post(':dispatchId/receipt')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  confirmReceipt(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: ConfirmReceiptDto,
  ) {
    return this.dispatches.confirmReceipt(farmId, dispatchId, req.user.id, dto);
  }

  @Post(':dispatchId/dispute')
  @HttpCode(HttpStatus.OK)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(WORKER, MANAGER, OWNER)
  disputeReceipt(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('dispatchId', ParseUUIDPipe) dispatchId: string,
    @Req() req: RequestWithUser,
    @Body() dto: DisputeReceiptDto,
  ) {
    return this.dispatches.disputeReceipt(farmId, dispatchId, req.user.id, dto);
  }
}
