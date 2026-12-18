import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';

import { UsersService } from '../users/users.service';
import { FarmsService } from '../farms/farms.service';
import { FarmMembersService } from '../farm-members/farm-members.service';
import { NotificationPreferencesService } from '../notifications/notification-preferences.service';
import { NotificationService } from '../notifications/notifications.service';

import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';

import { UpdateFarmDto } from '../farms/dto/create-farm.dto';
import { UpdatePreferencesDto } from '../notifications/dtos';
import { ChangeMyPasswordDto } from './dto/change-my-password.dto';
import {
  NotificationChannel,
  NotificationPriority,
} from '../notifications/enums';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { NotificationCategory } from '../notifications/enums/notification-category.enum';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly farmsService: FarmsService,
    private readonly farmMembersService: FarmMembersService,
    private readonly notificationService: NotificationService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
  ) {}

  // ============================================================
  // PERSONAL PROFILE
  // ============================================================

  async getMyProfile(userId: string) {
    return this.usersService.getProfile(userId);
  }

  async updateMyProfile(userId: string, dto: UpdateMyProfileDto) {
    if (!dto || Object.keys(dto).length === 0) {
      throw new BadRequestException('At least one profile field is required');
    }

    return this.usersService.updateProfile(userId, {
      fullName: dto.fullName,
      preferredLanguage: dto.preferredLanguage,
    });
  }

  async changeMyPassword(
    userId: string,
    dto: ChangeMyPasswordDto,
  ): Promise<void> {
    await this.usersService.changePassword(
      userId,
      dto.currentPassword,
      dto.newPassword,
    );

    try {
      await this.notificationService.send(userId, {
        title: 'Password changed',
        body:
          'Your password was changed. ' +
          'If this was not you, reset your password immediately.',

        channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],

        category:  NotificationCategory.PASSWORD_CHANGED,
        priority: NotificationPriority.HIGH,

        data: {
          action: 'password_changed',
          changedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to send password-change notification to ${userId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
  // ============================================================
  // PERSONAL NOTIFICATION PREFERENCES
  // ============================================================

  async getMyNotifications(userId: string) {
    return this.notificationPreferencesService.getUserPreferences(userId);
  }

  async updateMyNotifications(userId: string, dto: UpdatePreferencesDto) {
    if (!dto || Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'At least one notification preference is required',
      );
    }

    return this.notificationPreferencesService.updatePreferences(userId, dto);
  }

  async resetMyNotifications(userId: string) {
    return this.notificationPreferencesService.resetPreferences(userId);
  }

  // ============================================================
  // FARM SETTINGS
  // ============================================================

  async getFarmSettings(userId: string, farmId: string) {
    // FarmsService.findOne already performs membership authorization.
    // Avoid checking the same membership twice.
    const farm = await this.farmsService.findOne(farmId, userId);

    return {
      id: farm.id,
      name: farm.name,
      description: farm.description,
      country: farm.country,
      region: farm.region,
      subRegion: farm.subRegion,
      timezone: farm.timezone,
      areaHectares: farm.areaHectares,
      ownerId: farm.ownerId,
      createdAt: farm.createdAt,
      updatedAt: farm.updatedAt,
    };
  }

  async updateFarmSettings(userId: string, farmId: string, dto: UpdateFarmDto) {
    if (!dto || Object.keys(dto).length === 0) {
      throw new BadRequestException('At least one farm setting is required');
    }

    // FarmsService.update is responsible for enforcing owner-only
    // farm configuration changes.
    return this.farmsService.update(farmId, userId, dto);
  }

  // ============================================================
  // FARM NOTIFICATION PREFERENCES
  // ============================================================

  async getFarmNotificationPreferences(userId: string, farmId: string) {
    // Membership must be verified before accessing farm preferences.
    await this.farmMembersService.verifyAccess(userId, farmId);

    return this.notificationPreferencesService.getFarmPreferences(
      userId,
      farmId,
    );
  }

  async updateFarmNotificationPreferences(
    userId: string,
    farmId: string,
    dto: UpdatePreferencesDto,
  ) {
    if (!dto || Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'At least one notification preference is required',
      );
    }

    const member = await this.farmMembersService.verifyAccess(userId, farmId);

    if (member.role === FarmMemberRole.WORKER) {
      throw new ForbiddenException(
        'Workers cannot update farm notification preferences',
      );
    }

    return this.notificationPreferencesService.updateFarmPreferences(
      userId,
      farmId,
      dto,
    );
  }

  async deleteMyAccount(userId: string, dto: DeleteAccountDto): Promise<void> {
    await this.usersService.requestDeletion(userId, dto.password);
  }

  async cancelMyDeletion(userId: string): Promise<void> {
    await this.usersService.cancelDeletion(userId);
  }
}
