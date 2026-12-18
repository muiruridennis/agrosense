import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

import {
  PhoneVerificationChallenge,
  PhoneVerificationPurpose,
} from './entities/phone-verification.entity';
import { SmsService } from '../sms/sms.service';
import { SmsTemplatesService } from '../sms/templates/sms-templates.service';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';

const CODE_LENGTH = 6;
const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

@Injectable()
export class PhoneVerificationService {
  private readonly logger = new Logger(PhoneVerificationService.name);

  constructor(
    @InjectRepository(PhoneVerificationChallenge)
    private readonly challengeRepository: Repository<PhoneVerificationChallenge>,
    private readonly usersService: UsersService,

    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly smsService: SmsService,
    private readonly templatesService: SmsTemplatesService,
  ) {}

  async requestVerification(userId: string, requestedPhoneNumber?: string) {
    const user = await this.usersService.getById(userId);

    const phoneNumber = this.normalizePhoneNumber(
      requestedPhoneNumber ?? user.phoneNumber,
    );

    const isPhoneChange = phoneNumber !== user.phoneNumber;

    if (!isPhoneChange && user.isPhoneVerified) {
      throw new BadRequestException('Your phone number is already verified.');
    }

    const existingUser = await this.usersService.findByPhoneNumber(phoneNumber);

    if (existingUser && existingUser.id !== userId) {
      throw new ConflictException(
        'This phone number is already associated with another account.',
      );
    }

    const purpose = isPhoneChange
      ? PhoneVerificationPurpose.PHONE_CHANGE
      : PhoneVerificationPurpose.INITIAL_VERIFICATION;

    await this.enforceResendCooldown(userId, phoneNumber, purpose);

    const code = this.generateCode();
    const codeHash = this.hashCode(code);

    const challenge = this.challengeRepository.create({
      userId,
      phoneNumber,
      purpose,
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
      consumedAt: null,
    });

    // Invalidate previous active challenges for this user and purpose.
    await this.challengeRepository.update(
      {
        userId,
        purpose,
        consumedAt: IsNull(),
      },
      {
        consumedAt: new Date(),
      },
    );

    await this.challengeRepository.save(challenge);

    const template = isPhoneChange
      ? this.templatesService.phoneChange(code)
      : this.templatesService.phoneVerification(code);

    try {
      const result = await this.smsService.send({
        to: phoneNumber,
        message: template.message,
      });

      if (!result.success) {
        throw new ServiceUnavailableException(
          'Unable to send verification code.',
        );
      }
    } catch (error) {
      await this.challengeRepository.update(
        { id: challenge.id, consumedAt: IsNull() },
        { consumedAt: new Date() },
      );

      throw error;
    }

    return {
      message: 'Verification code sent successfully.',
      expiresInSeconds: CODE_TTL_MS / 1000,
      resendAvailableInSeconds: RESEND_COOLDOWN_MS / 1000,
    };
  }

  async confirmVerification(userId: string, code: string) {
    const challenge = await this.challengeRepository.findOne({
      where: {
        userId,
        consumedAt: IsNull(),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    if (!challenge) {
      throw new BadRequestException(
        'No active phone verification request was found.',
      );
    }

    const now = new Date();

    if (challenge.expiresAt <= now) {
      throw new BadRequestException(
        'Verification code has expired. Request a new one.',
      );
    }

    if (challenge.attempts >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Maximum verification attempts reached. Request a new code.',
        HttpStatus.TOO_MANY_REQUESTS, // 429
      );
    }

    const suppliedHash = this.hashCode(code);

    if (!this.safeCompare(suppliedHash, challenge.codeHash)) {
      await this.challengeRepository
        .createQueryBuilder()
        .update(PhoneVerificationChallenge)
        .set({
          attempts: () => '"attempts" + 1',
        })
        .where('id = :id', { id: challenge.id })
        .andWhere('"consumedAt" IS NULL')
        .andWhere('"attempts" < :maxAttempts', {
          maxAttempts: MAX_ATTEMPTS,
        })
        .execute();

      throw new BadRequestException('Invalid verification code.');
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        const challengeRepo = manager.getRepository(PhoneVerificationChallenge);

        const userRepo = manager.getRepository(User);

        // Atomically claim the challenge. Only one request can succeed.
        const consumed = await challengeRepo
          .createQueryBuilder()
          .update(PhoneVerificationChallenge)
          .set({ consumedAt: now })
          .where('id = :id', { id: challenge.id })
          .andWhere('"consumedAt" IS NULL')
          .andWhere('"expiresAt" > :now', { now })
          .andWhere('"attempts" < :maxAttempts', {
            maxAttempts: MAX_ATTEMPTS,
          })
          .andWhere('"codeHash" = :codeHash', {
            codeHash: suppliedHash,
          })
          .execute();

        if (consumed.affected !== 1) {
          throw new BadRequestException(
            'Verification request is no longer valid.',
          );
        }

        const userUpdate: Partial<User> = {
          isPhoneVerified: true,
        };

        if (challenge.purpose === PhoneVerificationPurpose.PHONE_CHANGE) {
          userUpdate.phoneNumber = challenge.phoneNumber;

          // Invalidate the current refresh session after a phone change.
          userUpdate.currentHashedRefreshToken = null;
        }

        const updateResult = await userRepo.update({ id: userId }, userUpdate);

        if (updateResult.affected !== 1) {
          throw new NotFoundException('User not found.');
        }
      });
    } catch (error) {
      // PostgreSQL unique constraint violation.
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        throw new ConflictException(
          'This phone number is already associated with another account.',
        );
      }

      throw error;
    }

    return {
      message:
        challenge.purpose === PhoneVerificationPurpose.PHONE_CHANGE
          ? 'Phone number changed and verified successfully.'
          : 'Phone number verified successfully.',
      isPhoneVerified: true,
    };
  }

  private async enforceResendCooldown(
    userId: string,
    phoneNumber: string,
    purpose: PhoneVerificationPurpose,
  ): Promise<void> {
    const latest = await this.challengeRepository.findOne({
      where: {
        userId,
        phoneNumber,
        purpose,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    if (!latest) {
      return;
    }

    const elapsed = Date.now() - latest.createdAt.getTime();

    if (elapsed < RESEND_COOLDOWN_MS) {
      const remaining = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
      throw new HttpException(
        `Please wait ${remaining} seconds before requesting another code.`,
        HttpStatus.TOO_MANY_REQUESTS, // 429
      );
    }
  }

  private normalizePhoneNumber(phoneNumber: string | null): string {
    if (!phoneNumber) {
      throw new BadRequestException(
        'Your account does not have a phone number.',
      );
    }

    const parsed = parsePhoneNumberFromString(phoneNumber, 'KE');

    if (!parsed || !parsed.isValid()) {
      throw new BadRequestException('Please provide a valid phone number.');
    }

    return parsed.number;
  }

  private generateCode(): string {
    return randomInt(0, 10 ** CODE_LENGTH)
      .toString()
      .padStart(CODE_LENGTH, '0');
  }

  private hashCode(code: string): string {
    const secret = this.configService.get<string>('PHONE_VERIFICATION_SECRET');

    if (!secret) {
      throw new ServiceUnavailableException(
        'Phone verification is not configured.',
      );
    }

    return createHmac('sha256', secret).update(code).digest('hex');
  }

  private safeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  }
}
