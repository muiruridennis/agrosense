//settings/phone-change.service.ts
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';

import { UsersService } from '../users/users.service';
import { SmsService } from '../sms/sms.service';

const CODE_LENGTH = 6;
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const REQUEST_COOLDOWN_MS = 60 * 1000;

@Injectable()
export class PhoneChangeService {
  private readonly logger = new Logger(PhoneChangeService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly smsService: SmsService,
  ) {}

  async requestChange(
    userId: string,
    newPhone: string,
  ): Promise<{ message: string }> {
    const user = await this.usersService.getById(userId);

    if (user.phoneNumber === newPhone) {
      throw new BadRequestException('That is already your phone number');
    }

    // Uses the NORMALIZING lookup — 0712... and +254712... are the same phone
    const existing = await this.usersService.findByPhoneNumber(newPhone);
    if (existing && existing.id !== userId) {
      throw new ConflictException(
        'That phone number is already registered to another account',
      );
    }

    // Cooldown
    if (user.phoneChangeCodeExpiresAt) {
      const issuedAt = user.phoneChangeCodeExpiresAt.getTime() - CODE_TTL_MS;
      if (Date.now() - issuedAt < REQUEST_COOLDOWN_MS) {
        throw new HttpException(
          'A code was just sent. Please wait a minute before requesting another.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const code = this.generateCode();
    const hash = this.hashCode(code);
    const expiresAt = new Date(Date.now() + CODE_TTL_MS);

    await this.usersService.startPhoneChange(userId, newPhone, hash, expiresAt);

    try {
      await this.smsService.send({
        to: newPhone,
        message: `Your AgroSense verification code is ${code}. Valid for 10 minutes. If you did not request this, ignore.`,
      });
    } catch (error) {
      await this.usersService.clearPhoneChange(userId);
      this.logger.error(
        `Failed to send phone-change SMS to ${newPhone}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new HttpException(
        'Could not send SMS. Please try again in a moment.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    return { message: 'Verification code sent to your new phone' };
  }

  async confirmChange(
    userId: string,
    code: string,
  ): Promise<{ message: string }> {
    const user = await this.usersService.getById(userId);

    if (!user.phoneChangeNewPhone || !user.phoneChangeCodeHash) {
      throw new BadRequestException(
        'No pending phone change. Request a new code first.',
      );
    }

    if (
      !user.phoneChangeCodeExpiresAt ||
      user.phoneChangeCodeExpiresAt < new Date()
    ) {
      await this.usersService.clearPhoneChange(userId);
      throw new BadRequestException(
        'Verification code has expired. Request a new one.',
      );
    }

    if (user.phoneChangeAttempts >= MAX_ATTEMPTS) {
      await this.usersService.clearPhoneChange(userId);
      throw new HttpException(
        'Too many incorrect attempts. Request a new code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const providedHash = this.hashCode(code);
    if (providedHash !== user.phoneChangeCodeHash) {
      await this.usersService.recordPhoneChangeAttempt(userId);
      const remaining = MAX_ATTEMPTS - (user.phoneChangeAttempts + 1);
      throw new BadRequestException(
        `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      );
    }

    // Verify new phone isn't taken NOW (another user might have claimed it
    // between request and confirm)
    const existing = await this.usersService.findByPhoneNumber(
      user.phoneChangeNewPhone,
    );
    if (existing && existing.id !== userId) {
      await this.usersService.clearPhoneChange(userId);
      throw new ConflictException(
        'That phone number was claimed by another account. Please try a different one.',
      );
    }

    await this.usersService.confirmPhoneChange(
      userId,
      user.phoneChangeNewPhone,
    );

    return {
      message: 'Phone number updated. Other devices have been logged out.',
    };
  }

  async cancelPending(userId: string): Promise<void> {
    await this.usersService.getById(userId); // throws if missing
    await this.usersService.clearPhoneChange(userId);
  }

  private generateCode(): string {
    return String(crypto.randomInt(100000, 999999 + 1));
  }

  private hashCode(code: string): string {
    return crypto.createHash('sha256').update(code).digest('hex');
  }
}
