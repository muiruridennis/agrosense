// farm-members/farm-members.controller.ts

import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { FarmMembersService } from './farm-members.service';
import { FarmOwnershipService } from './farm-ownership.service';
import { CreateFarmMemberDto } from './dtos/create-farm-member.dto';
import { UpdateFarmMemberDto } from './dtos/update-farm-member.dto';
import {
  OfferOwnershipTransferDto,
  RegenerateLoginCodeDto,
  RemoveMemberDto,
} from './dtos/member-actions.dto';
import { FarmMemberRole } from './entities/farm-member.entity';

import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import { FarmRoleGuard, RequiredRoles } from '../auth/guards/roles.guard';

import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';

type Q = Record<string, string | undefined>;

function intParam(v: string | undefined, name: string, def: number, min: number, max: number): number {
  if (v === undefined || v === '') return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new BadRequestException(`${name} must be a whole number between ${min} and ${max}`);
  }
  return n;
}

@Controller('farms/:farmId/members')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard, FarmRoleGuard)
export class FarmMembersController {
  constructor(
    private readonly members: FarmMembersService,
    private readonly ownership: FarmOwnershipService,
  ) {}

  // ===========================================================================
  // CREATE
  // ===========================================================================

  /**
   * Owner adds managers and workers; managers add workers; workers add nobody.
   * A first-time login code is SMSed to the member (delivery "sms", default) or,
   * for accounts that exist only on this farm, shown once (delivery "handover").
   */
  @Post()
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  create(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateFarmMemberDto,
  ) {
    return this.members.createMember(farmId, req.user.id, dto);
  }

  // ===========================================================================
  // LIST (static routes below come before ':memberId')
  // ===========================================================================

  /** ?role=worker&limit=50&offset=0. Workers see colleagues' phone numbers masked. */
  @Get()
  list(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Query() q: Q,
  ) {
    const role = q.role as FarmMemberRole | undefined;
    if (role !== undefined && !Object.values(FarmMemberRole).includes(role)) {
      throw new BadRequestException(`role must be one of: ${Object.values(FarmMemberRole).join(', ')}`);
    }
    return this.members.listMembers(farmId, req.user.id, {
      role,
      limit: intParam(q.limit, 'limit', 100, 1, 500),
      offset: intParam(q.offset, 'offset', 0, 0, 100_000),
    });
  }

  @Get('summary')
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  summary(@Param('farmId', ParseUUIDPipe) farmId: string, @Req() req: RequestWithUser) {
    return this.members.getMemberSummary(farmId, req.user.id);
  }

  /** Who added, changed, removed whom, and when. ?limit&offset&targetUserId */
  @Get('audit')
  @RequiredRoles(FarmMemberRole.OWNER)
  audit(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Query() q: Q,
  ) {
    return this.members.getAudit(farmId, req.user.id, {
      limit: intParam(q.limit, 'limit', 50, 1, 200),
      offset: intParam(q.offset, 'offset', 0, 0, 100_000),
      targetUserId: q.targetUserId,
    });
  }

  // ===========================================================================
  // OWNERSHIP TRANSFER (owner side). Static paths: must precede ':memberId'.
  // ===========================================================================

  /** The open offer for this farm, or null. */
  @Get('transfer-ownership')
  @RequiredRoles(FarmMemberRole.OWNER)
  pendingTransfer(@Param('farmId', ParseUUIDPipe) farmId: string, @Req() req: RequestWithUser) {
    return this.ownership.pendingForFarm(farmId, req.user.id);
  }

  /** Offer ownership. Nothing changes until the recipient accepts. */
  @Post('transfer-ownership')
  @RequiredRoles(FarmMemberRole.OWNER)
  offerTransfer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: OfferOwnershipTransferDto,
  ) {
    return this.ownership.offer(farmId, req.user.id, dto);
  }

  @Delete('transfer-ownership/:transferId')
  @RequiredRoles(FarmMemberRole.OWNER)
  async cancelTransfer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('transferId', ParseUUIDPipe) transferId: string,
    @Req() req: RequestWithUser,
  ) {
    await this.ownership.cancel(farmId, req.user.id, transferId);
    return { success: true };
  }

  // ===========================================================================
  // DETAIL / UPDATE / REMOVE
  // ===========================================================================

  @Get(':memberId')
  detail(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.members.getMemberView(farmId, memberId, req.user.id);
  }

  /** Owner manages managers and workers; manager manages workers only. */
  @Patch(':memberId')
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  update(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateFarmMemberDto,
  ) {
    return this.members.updateMember(farmId, memberId, req.user.id, dto);
  }

  @Delete(':memberId')
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  async remove(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Req() req: RequestWithUser,
    @Body() dto: RemoveMemberDto,
  ) {
    await this.members.removeMember(farmId, memberId, req.user.id, dto?.reason);
    return { success: true };
  }

  // ===========================================================================
  // LOGIN CODE
  // ===========================================================================

  /** Rate-limited to one code per account per minute. Delivery "sms" (default) or "handover". */
  @Post(':memberId/login-code')
  @HttpCode(200)
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  regenerateCode(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Req() req: RequestWithUser,
    @Body() dto: RegenerateLoginCodeDto,
  ) {
    return this.members.regenerateLoginCode(farmId, memberId, req.user.id, dto?.delivery ?? 'sms');
  }
}

// =============================================================================
// USER-SCOPED ENDPOINTS (no farm membership needed)
// =============================================================================

@Controller('users/me')
@UseGuards(JwtAuthenticationGuard)
export class UserFarmsController {
  constructor(
    private readonly members: FarmMembersService,
    private readonly ownership: FarmOwnershipService,
  ) {}

  @Get('farms')
  farms(@Req() req: RequestWithUser) {
    return this.members.findAccessibleFarms(req.user.id);
  }

  /** Ownership offers waiting for me to accept. */
  @Get('ownership-transfers')
  incomingTransfers(@Req() req: RequestWithUser) {
    return this.ownership.incoming(req.user.id);
  }

  @Post('ownership-transfers/:transferId/accept')
  @HttpCode(200)
  acceptTransfer(
    @Param('transferId', ParseUUIDPipe) transferId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.ownership.accept(req.user.id, transferId);
  }

  @Post('ownership-transfers/:transferId/decline')
  @HttpCode(200)
  async declineTransfer(
    @Param('transferId', ParseUUIDPipe) transferId: string,
    @Req() req: RequestWithUser,
  ) {
    await this.ownership.decline(req.user.id, transferId);
    return { success: true };
  }
}