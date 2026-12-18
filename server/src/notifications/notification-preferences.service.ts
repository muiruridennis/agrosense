// notifications/notification-preferences.service.ts
import {
  Injectable,
  Logger,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import {
  Frequency,
  NotificationPreference,
} from './entities/notification-preference.entity';
import { UpdatePreferencesDto } from './dtos';
import { FarmMembersService } from '../farm-members/farm-members.service';
import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';
 import { NotificationCategory } from './enums/notification-category.enum';


const VALID_CHANNELS = ['email', 'sms', 'push', 'inApp', 'whatsapp'];
const VALID_FREQUENCIES = Object.values(Frequency);
const VALID_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

@Injectable()
export class NotificationPreferencesService {
  private readonly logger = new Logger(NotificationPreferencesService.name);

  constructor(
    @InjectRepository(NotificationPreference)
    private readonly preferenceRepo: Repository<NotificationPreference>,
    private readonly farmMembersService: FarmMembersService,
  ) {}


getDefaultPreferences() {
  return {
    channels: {
      email: true,
      sms: true,
      push: true,
      inApp: true,
      whatsapp: false,
    },
    categories: {
      [NotificationCategory.HEALTH_ALERT]: {
        enabled: true,
        priority: 'critical' as const,
        frequency: Frequency.INSTANT,
      },
      [NotificationCategory.HEALTH_INCIDENT_OPENED]: {
        enabled: true,
        priority: 'high' as const,
        frequency: Frequency.INSTANT,
      },
      [NotificationCategory.HEALTH_TASK_ASSIGNED]: {
        enabled: true,
        priority: 'medium' as const,
        frequency: Frequency.INSTANT,
      },
      [NotificationCategory.VACCINATION_DUE]: {
        enabled: true,
        priority: 'medium' as const,
        frequency: Frequency.INSTANT,
      },
      [NotificationCategory.VACCINATION_MISSED]: {
        enabled: true,
        priority: 'high' as const,
        frequency: Frequency.INSTANT,
      },
      [NotificationCategory.PASSWORD_CHANGED]: {
        enabled: true,
        priority: 'high' as const,
        frequency: Frequency.INSTANT,
      },
    },
    quietHours: {
      enabled: true,
      start: '22:00',
      end: '08:00',
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      overrideForCritical: true,
    },
    defaultFrequency: Frequency.INSTANT,
    digestPreferences: {
      dailyTime: '09:00',
      weeklyDay: 'MON',
      weeklyTime: '09:00',
      includeCategories: [],  
    },
    escalationRules: null,
  };
}

  private buildDefaults(overrides: Partial<NotificationPreference> = {}) {
    return {
      ...this.getDefaultPreferences(),
      ...overrides,
    };
  }

  private async ensureGlobalPreferenceExists(
    userId: string,
  ): Promise<NotificationPreference> {
    const existing = await this.preferenceRepo.findOne({
      where: { userId, farmId: IsNull() },
    });

    if (existing) return existing;

    const created = this.preferenceRepo.create(
      this.buildDefaults({ userId, farmId: null }),
    );

    try {
      return await this.preferenceRepo.save(created);
    } catch (error: any) {
      if (error?.code === '23505') {
        return this.preferenceRepo.findOne({
          where: { userId, farmId: IsNull() },
        }) as Promise<NotificationPreference>;
      }
      throw error;
    }
  }

  private async ensureFarmPreferenceExists(
    userId: string,
    farmId: string,
  ): Promise<NotificationPreference> {
    await this.farmMembersService.verifyAccess(userId, farmId);

    const existing = await this.preferenceRepo.findOne({
      where: { userId, farmId },
    });

    if (existing) return existing;

    const created = this.preferenceRepo.create(
      this.buildDefaults({ userId, farmId }),
    );

    try {
      return await this.preferenceRepo.save(created);
    } catch (error: any) {
      if (error?.code === '23505') {
        return this.preferenceRepo.findOne({
          where: { userId, farmId },
        }) as Promise<NotificationPreference>;
      }
      throw error;
    }
  }

  async getUserPreferences(userId: string): Promise<NotificationPreference> {
    if (!userId || typeof userId !== 'string') {
      throw new BadRequestException('Valid user ID is required');
    }

    return this.ensureGlobalPreferenceExists(userId);
  }

  async getFarmPreferences(
    userId: string,
    farmId: string,
  ): Promise<NotificationPreference> {
    if (!userId || !farmId) {
      throw new BadRequestException('Valid user ID and farm ID are required');
    }

    return this.ensureFarmPreferenceExists(userId, farmId);
  }

  async updatePreferences(
    userId: string,
    dto: UpdatePreferencesDto,
  ): Promise<NotificationPreference> {
    const prefs = await this.ensureGlobalPreferenceExists(userId);

    const next = this.mergePreferencePatch(prefs, dto);
    return this.preferenceRepo.save(next);
  }

  async updateFarmPreferences(
    userId: string,
    farmId: string,
    dto: UpdatePreferencesDto,
  ): Promise<NotificationPreference> {
    await this.farmMembersService.verifyAccess(userId, farmId, [
      FarmMemberRole.OWNER,
      FarmMemberRole.MANAGER,
    ]);
    const prefs = await this.ensureFarmPreferenceExists(userId, farmId);
    const next = this.mergePreferencePatch(prefs, dto);
    return this.preferenceRepo.save(next);
  }

  async resetPreferences(userId: string): Promise<NotificationPreference> {
    const prefs = await this.ensureGlobalPreferenceExists(userId);
    const defaults = this.buildDefaults({ userId, farmId: null, id: prefs.id });
    Object.assign(prefs, defaults);
    return this.preferenceRepo.save(prefs);
  }

  async resetFarmPreferences(
    userId: string,
    farmId: string,
  ): Promise<NotificationPreference> {
    await this.farmMembersService.verifyAccess(userId, farmId);
    const prefs = await this.ensureFarmPreferenceExists(userId, farmId);
    const defaults = this.buildDefaults({ userId, farmId, id: prefs.id });
    Object.assign(prefs, defaults);
    return this.preferenceRepo.save(prefs);
  }

  async updateChannels(
    userId: string,
    channels: Record<string, boolean>,
  ): Promise<NotificationPreference> {
    const prefs = await this.ensureGlobalPreferenceExists(userId);
    const nextChannels = this.validateChannels(channels, prefs.channels);
    prefs.channels = { ...prefs.channels, ...nextChannels };
    return this.preferenceRepo.save(prefs);
  }

  async updateFarmChannels(
    userId: string,
    farmId: string,
    channels: Record<string, boolean>,
  ): Promise<NotificationPreference> {
    await this.farmMembersService.verifyAccess(userId, farmId);
    const prefs = await this.ensureFarmPreferenceExists(userId, farmId);
    const nextChannels = this.validateChannels(channels, prefs.channels);
    prefs.channels = { ...prefs.channels, ...nextChannels };
    return this.preferenceRepo.save(prefs);
  }

  async updateQuietHours(
    userId: string,
    quietHours: any,
  ): Promise<NotificationPreference> {
    const prefs = await this.ensureGlobalPreferenceExists(userId);
    prefs.quietHours = this.validateQuietHours({
      ...prefs.quietHours,
      ...quietHours,
    });
    return this.preferenceRepo.save(prefs);
  }

  async updateFarmQuietHours(
    userId: string,
    farmId: string,
    quietHours: any,
  ): Promise<NotificationPreference> {
    await this.farmMembersService.verifyAccess(userId, farmId);
    const prefs = await this.ensureFarmPreferenceExists(userId, farmId);
    prefs.quietHours = this.validateQuietHours({
      ...prefs.quietHours,
      ...quietHours,
    });
    return this.preferenceRepo.save(prefs);
  }

  async updateCategory(
    userId: string,
    category: string,
    settings: {
      enabled: boolean;
      frequency?: Frequency;
      priority?: 'low' | 'medium' | 'high' | 'critical';
    },
  ): Promise<NotificationPreference> {
    const prefs = await this.ensureGlobalPreferenceExists(userId);
    if (!category) throw new BadRequestException('Category is required');

    const current = prefs.categories?.[category] ?? {
      enabled: true,
      priority: 'medium',
      frequency: Frequency.DAILY,
    };
    const next = {
      enabled: settings.enabled,
      priority: settings.priority ?? current.priority,
      frequency: settings.frequency ?? current.frequency,
    };

    if (!VALID_FREQUENCIES.includes(next.frequency)) {
      throw new BadRequestException(`Invalid frequency: ${next.frequency}`);
    }
    if (!['low', 'medium', 'high', 'critical'].includes(next.priority)) {
      throw new BadRequestException(`Invalid priority: ${next.priority}`);
    }

    prefs.categories = { ...prefs.categories, [category]: next };
    return this.preferenceRepo.save(prefs);
  }

  async isChannelEnabled(userId: string, channel: string): Promise<boolean> {
    const prefs = await this.ensureGlobalPreferenceExists(userId);
    const key = this.normalizeChannelName(channel);
    return prefs.channels?.[key] ?? true;
  }

  async isCategoryEnabled(userId: string, category: string): Promise<boolean> {
    if (!category) return true;
    const prefs = await this.ensureGlobalPreferenceExists(userId);
    return prefs.categories?.[category]?.enabled ?? true;
  }

  isCurrentlyInQuietHours(quietHours: any): boolean {
    if (!quietHours?.enabled) return false;
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dayName = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][
      now.getDay()
    ];

    if (quietHours.days && !quietHours.days.includes(dayName)) {
      return false;
    }

    const start = quietHours.start;
    const end = quietHours.end;
    const startMinutes = this.toMinutes(start);
    const endMinutes = this.toMinutes(end);
    const nowMinutes = this.toMinutes(currentTime);

    if (startMinutes === null || endMinutes === null || nowMinutes === null) {
      return false;
    }

    if (startMinutes <= endMinutes) {
      return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
    }

    return nowMinutes >= startMinutes || nowMinutes <= endMinutes;
  }

  private mergePreferencePatch(
    prefs: NotificationPreference,
    dto: UpdatePreferencesDto,
  ): NotificationPreference {
    const safe: Partial<NotificationPreference> = { ...prefs };

    if (dto.channels) {
      safe.channels = this.validateChannels(
        dto.channels,
        prefs.channels,
      ) as NotificationPreference['channels'];
    }
    if (dto.quietHours) {
      safe.quietHours = this.validateQuietHours({
        ...prefs.quietHours,
        ...dto.quietHours,
      });
    }
    if (dto.categories) {
      const mergedCategories = { ...(prefs.categories ?? {}) };
      for (const [category, setting] of Object.entries(dto.categories)) {
        if (!setting || typeof setting !== 'object') {
          throw new BadRequestException(
            `Category ${category} settings are invalid`,
          );
        }

        mergedCategories[category] = {
          ...(mergedCategories[category] ?? {
            enabled: true,
            priority: 'medium',
            frequency: Frequency.DAILY,
          }),
          ...setting,
        };

        if (!VALID_FREQUENCIES.includes(mergedCategories[category].frequency)) {
          throw new BadRequestException(`Invalid frequency for ${category}`);
        }
        if (
          !['low', 'medium', 'high', 'critical'].includes(
            mergedCategories[category].priority,
          )
        ) {
          throw new BadRequestException(`Invalid priority for ${category}`);
        }
      }
      safe.categories = mergedCategories;
    }
    if (dto.defaultFrequency) {
      if (!VALID_FREQUENCIES.includes(dto.defaultFrequency as Frequency)) {
        throw new BadRequestException(
          `Invalid defaultFrequency: ${dto.defaultFrequency}`,
        );
      }
      safe.defaultFrequency = dto.defaultFrequency as Frequency;
    }
    if (dto.digestPreferences) {
      safe.digestPreferences = {
        ...(prefs.digestPreferences ?? {
          dailyTime: '09:00',
          weeklyDay: 'MON',
          weeklyTime: '09:00',
          includeCategories: [],
        }),
        ...dto.digestPreferences,
      };
    }
    if (dto.escalationRules !== undefined) {
      safe.escalationRules = dto.escalationRules
        ? this.validateEscalationRules(dto.escalationRules)
        : null;
    }

    return Object.assign(prefs, safe) as NotificationPreference;
  }

  private validateChannels(
    incoming: Record<string, boolean>,
    current: NotificationPreference['channels'] = {
      inApp: true,
      email: true,
      sms: true,
      whatsapp: false,
      push: true,
    },
  ): NotificationPreference['channels'] {
    const merged = { ...current } as NotificationPreference['channels'];

    for (const [key, value] of Object.entries(incoming)) {
      if (!VALID_CHANNELS.includes(key)) {
        throw new BadRequestException(`Invalid channel: ${key}`);
      }
      if (typeof value !== 'boolean') {
        throw new BadRequestException(`Channel ${key} must be boolean`);
      }
      merged[key as keyof NotificationPreference['channels']] = value;
    }

    return merged;
  }

  private validateQuietHours(
    quietHours: any,
  ): NotificationPreference['quietHours'] {
    if (!quietHours) return null;
    const next = { ...quietHours };

    if (next.enabled !== undefined && typeof next.enabled !== 'boolean') {
      throw new BadRequestException('quietHours.enabled must be a boolean');
    }
    if (next.enabled === undefined) next.enabled = !!quietHours.enabled;
    if (next.start && !this.isValidTime(next.start)) {
      throw new BadRequestException('quietHours.start must be HH:MM format');
    }
    if (next.end && !this.isValidTime(next.end)) {
      throw new BadRequestException('quietHours.end must be HH:MM format');
    }
    if (next.days) {
      if (
        !Array.isArray(next.days) ||
        next.days.some((day: string) => !VALID_DAYS.includes(day))
      ) {
        throw new BadRequestException(
          'quietHours.days must be a valid list of day codes like MON, TUE',
        );
      }
    }
    if (
      next.overrideForCritical !== undefined &&
      typeof next.overrideForCritical !== 'boolean'
    ) {
      throw new BadRequestException(
        'quietHours.overrideForCritical must be a boolean',
      );
    }

    return next;
  }

  private validateEscalationRules(
    rules: any,
  ): NotificationPreference['escalationRules'] {
    if (!rules || typeof rules !== 'object') {
      throw new BadRequestException(
        'escalationRules must be an object when set',
      );
    }
    if (typeof rules.enabled !== 'boolean') {
      throw new BadRequestException(
        'escalationRules.enabled must be a boolean',
      );
    }
    if (!Number.isInteger(rules.afterMinutes) || rules.afterMinutes < 0) {
      throw new BadRequestException(
        'escalationRules.afterMinutes must be a non-negative integer',
      );
    }
    if (!Array.isArray(rules.escalateTo)) {
      throw new BadRequestException(
        'escalationRules.escalateTo must be an array',
      );
    }
    if (
      rules.customUserIds !== undefined &&
      !Array.isArray(rules.customUserIds)
    ) {
      throw new BadRequestException(
        'escalationRules.customUserIds must be an array when provided',
      );
    }
    return rules;
  }

  private isValidTime(time: string): boolean {
    return typeof time === 'string' && TIME_RE.test(time);
  }

  private toMinutes(value: string): number | null {
    if (!this.isValidTime(value)) return null;
    const [hours, minutes] = value.split(':').map((part) => Number(part));
    return hours * 60 + minutes;
  }

  private normalizeChannelName(channel: string): string {
    const map: Record<string, string> = {
      email: 'email',
      sms: 'sms',
      push: 'push',
      in_app: 'inApp',
      inapp: 'inApp',
      whatsapp: 'whatsapp',
    };
    return map[channel.toLowerCase()] || channel;
  }
}
