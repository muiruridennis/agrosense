import { PhoneChangeService } from './phone-change.service';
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
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import { UpdateFarmDto } from '../farms/dto/create-farm.dto';
import { UpdatePreferencesDto } from '../notifications/dtos';
import { SettingsService } from './settings.service';
import { ChangeMyPasswordDto } from './dto/change-my-password.dto';
import { Throttle } from '@nestjs/throttler';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { ConfirmPhoneChangeDto } from './dto/confirm-phone-change.dto';
import { RequestPhoneChangeDto } from './dto/request-phone-change.dto';

@UseGuards(JwtAuthenticationGuard)
@Controller()
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
    private readonly phoneChangeService: PhoneChangeService,
  ) {}

  @Get('settings/me')
  getMyProfile(@Req() req: RequestWithUser) {
    return this.settingsService.getMyProfile(req.user.id);
  }

  @Patch('settings/me')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  updateMyProfile(
    @Req() req: RequestWithUser,
    @Body() dto: UpdateMyProfileDto,
  ) {
    return this.settingsService.updateMyProfile(req.user.id, dto);
  }

  @Get('settings/me/notifications')
  getMyNotifications(@Req() req: RequestWithUser) {
    return this.settingsService.getMyNotifications(req.user.id);
  }

  @Post('settings/me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changeMyPassword(
    @Req() req: RequestWithUser,
    @Body() dto: ChangeMyPasswordDto,
  ): Promise<void> {
    await this.settingsService.changeMyPassword(req.user.id, dto);
  }

  @Patch('settings/me/notifications')
  updateMyNotifications(
    @Req() req: RequestWithUser,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.settingsService.updateMyNotifications(req.user.id, dto);
  }

  @Post('settings/me/notifications/reset')
  @HttpCode(HttpStatus.OK)
  resetMyNotifications(@Req() req: RequestWithUser) {
    return this.settingsService.resetMyNotifications(req.user.id);
  }

  @Get('farms/:farmId/settings')
  getFarmSettings(
    @Req() req: RequestWithUser,
    @Param('farmId', ParseUUIDPipe) farmId: string,
  ) {
    return this.settingsService.getFarmSettings(req.user.id, farmId);
  }

  @Patch('farms/:farmId/settings')
  updateFarmSettings(
    @Req() req: RequestWithUser,
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Body() dto: UpdateFarmDto,
  ) {
    return this.settingsService.updateFarmSettings(req.user.id, farmId, dto);
  }

  @Get('farms/:farmId/settings/notifications')
  getFarmNotificationPreferences(
    @Req() req: RequestWithUser,
    @Param('farmId', ParseUUIDPipe) farmId: string,
  ) {
    return this.settingsService.getFarmNotificationPreferences(
      req.user.id,
      farmId,
    );
  }

  @Patch('farms/:farmId/settings/notifications')
  updateFarmNotificationPreferences(
    @Req() req: RequestWithUser,
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.settingsService.updateFarmNotificationPreferences(
      req.user.id,
      farmId,
      dto,
    );
  }

  @Post('settings/me/delete-account')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async deleteMyAccount(
    @Req() req: RequestWithUser,
    @Body() dto: DeleteAccountDto,
  ): Promise<void> {
    await this.settingsService.deleteMyAccount(req.user.id, dto);
  }

  @Post('settings/me/cancel-deletion')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancelMyDeletion(@Req() req: RequestWithUser): Promise<void> {
    await this.settingsService.cancelMyDeletion(req.user.id);
  }

  @Post('settings/me/phone/request-change')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 10 * 60_000 } }) // 3 per 10 minutes
  async requestPhoneChange(
    @Req() req: RequestWithUser,
    @Body() dto: RequestPhoneChangeDto,
  ) {
    return this.phoneChangeService.requestChange(req.user.id, dto.newPhone);
  }

  @Post('settings/me/phone/confirm-change')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 15 * 60_000 } }) // 5 per 15 minutes
  async confirmPhoneChange(
    @Req() req: RequestWithUser,
    @Body() dto: ConfirmPhoneChangeDto,
  ) {
    return this.phoneChangeService.confirmChange(req.user.id, dto.code);
  }

  @Post('settings/me/phone/cancel-change')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancelPhoneChange(@Req() req: RequestWithUser) {
    await this.phoneChangeService.cancelPending(req.user.id);
  }
}
