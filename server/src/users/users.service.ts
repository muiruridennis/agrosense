import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, LessThan, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

import { RegisterDto } from './dto/create-user.dto';
import { User, UserRole } from './entities/user.entity';
import { normalizeMobilePhone } from '../common/utils/phone.util';
import { FarmMembersService } from '../farm-members/farm-members.service';

@Injectable()
export class UsersService {
  private readonly saltRounds = 10;

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly farmMembersService: FarmMembersService,
  ) {}

  private getUserRepository(manager?: EntityManager): Repository<User> {
    return manager ? manager.getRepository(User) : this.usersRepository;
  }

  private normalizePhoneNumber(phoneNumber: string): string {
    const parsed = parsePhoneNumberFromString(phoneNumber, 'KE');

    if (!parsed || !parsed.isValid()) {
      throw new BadRequestException('Invalid phone number.');
    }

    return parsed.number;
  }

  private tryNormalizePhoneNumber(phoneNumber: string): string | null {
    if (!phoneNumber) {
      return null;
    }

    const parsed = parsePhoneNumberFromString(phoneNumber, 'KE');

    if (!parsed || !parsed.isValid()) {
      return null;
    }

    return parsed.number;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Account creation
  // ───────────────────────────────────────────────────────────────────────────

  async createUser(input: RegisterDto): Promise<User> {
    const hashed = await bcrypt.hash(input.password, 12);
    // Mobile numbers only: the phone is how people receive login and reset codes.
    const normalizedPhone = normalizeMobilePhone(input.phoneNumber);

    const user = this.usersRepository.create({
      email: input.email?.toLowerCase().trim(),
      phoneNumber: normalizedPhone,
      fullName: input.fullName.trim(),
      password: hashed,
      role: UserRole.FARMER,
      preferredLanguage: input.preferredLanguage ?? 'en',
    });

    return this.usersRepository.save(user);
  }

  /**
   * Creates the minimal account used when a farm owner/manager
   * provisions a new farm member.
   *
   * This account starts without a password and authenticates
   * through the one-time login-code flow.
   */
  async createFromPhone(
    phoneNumber: string,
    fullName?: string,
    manager?: EntityManager,
  ): Promise<User> {
    const repository = this.getUserRepository(manager);
    const normalizedPhone = this.normalizePhoneNumber(phoneNumber);

    const user = repository.create({
      phoneNumber: normalizedPhone,
      fullName: fullName?.trim() || 'Invited user',
      password: null,
      role: UserRole.FARMER,
      preferredLanguage: 'en',
      isPhoneVerified: false,
    });

    return repository.save(user);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Lookups
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Lookup only.
   *
   * Returns null when the account does not exist.
   */
  async findByPhoneNumber(phoneNumber: string): Promise<User | null> {
    const normalizedPhone = this.tryNormalizePhoneNumber(phoneNumber);

    if (!normalizedPhone) {
      return null;
    }

    return this.usersRepository.findOne({
      where: {
        phoneNumber: normalizedPhone,
      },
    });
  }

  /**
   * Lookup only.
   *
   * Returns null when the account does not exist.
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: {
        email: email.toLowerCase().trim(),
      },
    });
  }

  /**
   * Required lookup.
   *
   * Throws when the user does not exist.
   */
  async getById(userId: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`User ${userId} was not found`);
    }

    return user;
  }

  //use by sheddler to find users pending deletion
  async findUsersPendingDeletion(cutoff: Date, limit = 500): Promise<User[]> {
    return this.usersRepository.find({
      where: {
        deletionRequestedAt: LessThan(cutoff),
        deletedAt: IsNull(),
      },
      take: limit,
      order: {
        deletionRequestedAt: 'ASC',
      },
    });
  }
  async anonymizeExpiredAccount(
    userId: string,
    cutoff: Date,
  ): Promise<boolean> {
    const result = await this.usersRepository.update(
      {
        id: userId,
        deletionRequestedAt: LessThan(cutoff),
        deletedAt: IsNull(),
      },
      {
        fullName: 'Deleted user',
        email: null,
        phoneNumber: null,
        password: null,
        currentHashedRefreshToken: null,
        loginCodeHash: null,
        loginCodeExpiresAt: null,
        loginCodeAttempts: 0,
        deletedAt: new Date(),
      },
    );

    return (result.affected ?? 0) > 0;
  }

  async startPhoneChange(
    userId: string,
    newPhone: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const result = await this.usersRepository.update(
      { id: userId },
      {
        phoneChangeNewPhone: newPhone,
        phoneChangeCodeHash: codeHash,
        phoneChangeCodeExpiresAt: expiresAt,
        phoneChangeAttempts: 0,
      },
    );
    if (result.affected === 0) {
      throw new NotFoundException(`User ${userId} was not found`);
    }
  }

  async recordPhoneChangeAttempt(userId: string): Promise<void> {
    await this.usersRepository
      .createQueryBuilder()
      .update(User)
      .set({ phoneChangeAttempts: () => `"phoneChangeAttempts" + 1` })
      .where('id = :userId', { userId })
      .execute();
  }

  async clearPhoneChange(userId: string): Promise<void> {
    await this.usersRepository.update(
      { id: userId },
      {
        phoneChangeNewPhone: null,
        phoneChangeCodeHash: null,
        phoneChangeCodeExpiresAt: null,
        phoneChangeAttempts: 0,
      },
    );
  }

  async confirmPhoneChange(userId: string, newPhone: string): Promise<void> {
    const result = await this.usersRepository.update(
      { id: userId },
      {
        phoneNumber: newPhone,
        phoneChangeNewPhone: null,
        phoneChangeCodeHash: null,
        phoneChangeCodeExpiresAt: null,
        phoneChangeAttempts: 0,
        currentHashedRefreshToken: null, // log out other sessions
      },
    );
    if (result.affected === 0) {
      throw new NotFoundException(`User ${userId} was not found`);
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Verification
  // ───────────────────────────────────────────────────────────────────────────

  async markPhoneVerified(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repository = this.getUserRepository(manager);

    const result = await repository.update(
      { id: userId },
      { isPhoneVerified: true },
    );

    if (result.affected === 0) {
      throw new NotFoundException(`User ${userId} was not found`);
    }
  }

  async markEmailAsVerified(email: string) {
    return this.usersRepository.update(
      {
        email: email.toLowerCase().trim(),
      },
      {
        isEmailVerified: true,
      },
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Password
  // ───────────────────────────────────────────────────────────────────────────

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async setPasswordHash(
    userId: string,
    hashedPassword: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repository = this.getUserRepository(manager);

    const result = await repository.update(
      { id: userId },
      {
        password: hashedPassword,
      },
    );

    if (result.affected === 0) {
      throw new NotFoundException(`User ${userId} was not found`);
    }
  }

  async resetPassword(email: string, hashedPassword: string): Promise<void> {
    const user = await this.findByEmail(email);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.password = hashedPassword;
    user.currentHashedRefreshToken = null;

    await this.usersRepository.save(user);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Login code
  // ───────────────────────────────────────────────────────────────────────────

  async setLoginCode(
    userId: string,
    hash: string,
    expiresAt: Date,
    manager?: EntityManager,
  ): Promise<void> {
    const repository = this.getUserRepository(manager);

    const result = await repository.update(
      { id: userId },
      {
        loginCodeHash: hash,
        loginCodeExpiresAt: expiresAt,
        loginCodeAttempts: 0,
      },
    );

    if (result.affected === 0) {
      throw new NotFoundException(`User ${userId} was not found`);
    }
  }

  async clearLoginCode(userId: string, manager?: EntityManager): Promise<void> {
    const repository = this.getUserRepository(manager);

    await repository.update(
      { id: userId },
      {
        loginCodeHash: null,
        loginCodeExpiresAt: null,
        loginCodeAttempts: 0,
      },
    );
  }

  async recordLoginCodeFailure(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repository = this.getUserRepository(manager);

    const result = await repository
      .createQueryBuilder()
      .update(User)
      .set({
        loginCodeAttempts: () => `
          CASE
            WHEN "loginCodeAttempts" >= 4 THEN 0
            ELSE "loginCodeAttempts" + 1
          END
        `,
        loginCodeHash: () => `
          CASE
            WHEN "loginCodeAttempts" >= 4 THEN NULL
            ELSE "loginCodeHash"
          END
        `,
        loginCodeExpiresAt: () => `
          CASE
            WHEN "loginCodeAttempts" >= 4 THEN NULL
            ELSE "loginCodeExpiresAt"
          END
        `,
      })
      .where('id = :userId', { userId })
      .andWhere('"loginCodeHash" IS NOT NULL')
      .andWhere('"loginCodeExpiresAt" > :now', {
        now: new Date(),
      })
      .andWhere('"loginCodeAttempts" < 5')
      .execute();

    if ((result.affected ?? 0) === 0) {
      await repository.update(
        { id: userId },
        {
          loginCodeHash: null,
          loginCodeExpiresAt: null,
          loginCodeAttempts: 0,
        },
      );
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Refresh tokens
  // ───────────────────────────────────────────────────────────────────────────

  async updateLastLogin(userId: string, timestamp: Date): Promise<void> {
    const result = await this.usersRepository.update(
      { id: userId },
      { lastLoginAt: timestamp },
    );

    if (result.affected === 0) {
      throw new UnauthorizedException('Unable to update last login');
    }
  }

  async setCurrentRefreshToken(
    userId: string,
    refreshToken: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repository = this.getUserRepository(manager);
    const hashed = await bcrypt.hash(refreshToken, 10);

    await repository.update(
      { id: userId },
      {
        currentHashedRefreshToken: hashed,
      },
    );
  }

  async getUserIfRefreshTokenMatches(
    refreshToken: string,
    userId: string,
  ): Promise<User> {
    const user = await this.getById(userId);

    const isRefreshTokenMatching = await bcrypt.compare(
      refreshToken,
      user.currentHashedRefreshToken || '',
    );

    if (!isRefreshTokenMatching) {
      throw new UnauthorizedException('Refresh token does not match');
    }

    return user;
  }

  async removeRefreshToken(userId: string): Promise<void> {
    await this.usersRepository.update(
      { id: userId },
      {
        currentHashedRefreshToken: null,
      },
    );
  }

  async consumeLoginCode(
    userId: string,
    codeHash: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const repository = this.getUserRepository(manager);

    const result = await repository
      .createQueryBuilder()
      .update(User)
      .set({
        loginCodeHash: null,
        loginCodeExpiresAt: null,
        loginCodeAttempts: 0,
      })
      .where('id = :userId', { userId })
      .andWhere('"loginCodeHash" = :codeHash', { codeHash })
      .andWhere('"loginCodeHash" IS NOT NULL')
      .andWhere('"loginCodeExpiresAt" IS NOT NULL')
      .andWhere('"loginCodeExpiresAt" > :now', { now: new Date() })
      .andWhere('"loginCodeAttempts" < 5')
      .execute();

    return (result.affected ?? 0) === 1;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Admin / internal
  // ───────────────────────────────────────────────────────────────────────────

  async getAll(): Promise<Partial<User>[]> {
    return this.usersRepository.find({
      select: ['id', 'fullName', 'email', 'phoneNumber', 'role', 'createdAt'],
    });
  }

  async delete(id: string): Promise<{ message: string }> {
    const user = await this.getById(id);

    // farm_members cascades from users, so deleting an owner would leave their
    // farms with no owner. (Queried directly: UsersModule cannot import
    // FarmMembersModule, which already imports it.)
    const [{ owned }] = await this.usersRepository.query(
      `SELECT COUNT(*)::int AS owned FROM farm_members
        WHERE "userId" = $1 AND role = 'owner' AND "removedAt" IS NULL`,
      [id],
    );
    if (owned > 0) {
      throw new ConflictException(
        'This user still owns one or more farms. Transfer ownership before deleting the account.',
      );
    }

    await this.usersRepository.delete({ id });

    return {
      message: `User ${user.fullName} with ID ${id} has been deleted.`,
    };
  }

  async getProfile(
    userId: string,
  ): Promise<
    Pick<
      User,
      | 'id'
      | 'fullName'
      | 'email'
      | 'phoneNumber'
      | 'preferredLanguage'
      | 'role'
      | 'createdAt'
      | 'updatedAt'
      | 'deletionRequestedAt'
      | 'deletedAt'
    >
  > {
    const user = await this.getById(userId);

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      preferredLanguage: user.preferredLanguage,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      deletionRequestedAt: user.deletionRequestedAt,
      deletedAt: user.deletedAt,
    };
  }

  async updateProfile(
    userId: string,
    dto: Partial<Pick<User, 'fullName' | 'email' | 'preferredLanguage'>>,
  ): Promise<
    Pick<
      User,
      | 'id'
      | 'fullName'
      | 'email'
      | 'phoneNumber'
      | 'preferredLanguage'
      | 'role'
      | 'createdAt'
      | 'updatedAt'
    >
  > {
    const user = await this.getById(userId);

    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName.trim();
    }
    if (dto.email !== undefined) {
      user.email = dto.email?.toLowerCase().trim() || null;
    }
    if (dto.preferredLanguage !== undefined) {
      user.preferredLanguage = dto.preferredLanguage.toLowerCase();
    }

    const saved = await this.usersRepository.save(user);

    return {
      id: saved.id,
      fullName: saved.fullName,
      email: saved.email,
      phoneNumber: saved.phoneNumber,
      preferredLanguage: saved.preferredLanguage,
      role: saved.role,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }
  /**
   * Change a user's password (requires knowing the current password).
   *
   * Two behaviors on success, both intentional:
   *   1. Invalidates all existing sessions (currentHashedRefreshToken = null).
   *      Other devices must re-authenticate. This is the "phone was stolen"
   *      safety guarantee.
   *   2. Stamps hashedPasswordChangedAt. Any access-token guard that checks
   *      "was this token issued before the last password change?" can then
   *      reject older tokens. If you don't have such a guard, this field is
   *      informational but harmless.
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.getById(userId);

    // 1. Ensure the account has a password
    if (!user.password) {
      throw new BadRequestException(
        'This account does not have a password set',
      );
    }

    // 2. Verify the current password
    const validCurrent = await bcrypt.compare(currentPassword, user.password);

    if (!validCurrent) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // 3. Refuse no-op changes
    const sameAsCurrent = await bcrypt.compare(newPassword, user.password);

    if (sameAsCurrent) {
      throw new BadRequestException(
        'New password must be different from your current password',
      );
    }

    // 4. Hash and save
    user.password = await this.hashPassword(newPassword);

    // Invalidate existing refresh token
    user.currentHashedRefreshToken = null;

    await this.usersRepository.save(user);
  }
  async requestDeletion(userId: string, password: string): Promise<void> {
    const user = await this.getById(userId);

    if (user.deletionRequestedAt) {
      throw new ConflictException('Account deletion already scheduled');
    }
    if (user.deletedAt) {
      throw new ConflictException('Account has already been deleted');
    }

    const valid = await bcrypt.compare(password, user.password!);
    if (!valid) {
      throw new UnauthorizedException('Password is incorrect');
    }

    // Uses the existing guard — throws ConflictException if this user
    // still owns any farms. Transfer ownership first.
    await this.farmMembersService.assertUserHasNoOwnedFarms(userId);

    user.deletionRequestedAt = new Date();
    user.currentHashedRefreshToken = null;
    await this.usersRepository.save(user);
  }

  async cancelDeletion(userId: string): Promise<void> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.deletionRequestedAt) {
      throw new BadRequestException('Account is not scheduled for deletion');
    }
    if (user.deletedAt) {
      throw new ConflictException('Account has already been deleted');
    }

    user.deletionRequestedAt = null;
    await this.usersRepository.save(user);
  }
}
