import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { timingSafeEqual } from 'crypto';
import { Response } from 'express';
import { v4 as uuid } from 'uuid';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { RegisterDto } from './dtos/auth.dto';
import {
  TokenPayload,
  RefreshTokenPayload,
} from './interfaces/token-payload.interface';
import { AuthCookie } from './interfaces/auth-cookie.interface';
import * as bcrypt from 'bcrypt';
import { PostgresErrorCode } from '../database/postgresErrorCodes.enum';
import { hashLoginCode, normalizeLoginCode } from './utils/login-code.util';
import { MAX_LOGIN_CODE_ATTEMPTS } from './login-code.constants';
import { stripSensitive, type SafeUser } from './sanitize-user';
import { tryNormalizeMobilePhone } from '../common/utils/phone.util';

/**
 * Returned for EVERY way a code login can fail (unknown number, account that
 * uses a password, no code pending, expired, locked, wrong code). Different
 * messages would let anyone discover which phone numbers have accounts and what
 * state they are in.
 */
export const LOGIN_CODE_FAILURE_MESSAGE =
  'Invalid phone or code, or the code has expired. If you already set a password, sign in with it instead. Otherwise ask the person who invited you for a new code.';

@Injectable()
export class AuthService {
  private readonly isProd: boolean;
  private readonly cookieSameSite: 'lax' | 'none';
  /** A real bcrypt hash of a random string, used to equalize timing when there is nothing to compare. */
  private readonly dummyHash: Promise<string>;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.isProd = this.configService.get<string>('NODE_ENV') === 'production';
    this.cookieSameSite = this.isProd ? 'none' : 'lax';
    this.dummyHash = bcrypt.hash(uuid(), 12);
  }

  async validateUser(identifier: string, password: string): Promise<any> {
    // Check if identifier is email (contains @) or phone number
    const isEmail = identifier.includes('@');

    let user: User | null | undefined;
    if (isEmail) {
      user = await this.usersService.findByEmail(identifier);
    } else {
      // Members are stored as E.164 (+2547...). Normalize what was typed so
      // "0712 345 678" finds them; fall back to the raw value for older rows
      // that were stored exactly as typed.
      const normalized = tryNormalizeMobilePhone(identifier);
      user = normalized
        ? await this.usersService.findByPhoneNumber(normalized)
        : null;
      if (!user) {
        user = await this.usersService.findByPhoneNumber(
          identifier.replace(/\s/g, ''),
        );
      }
    }

    // Always run one bcrypt comparison: an unknown user, or a member who has not
    // set a password yet (password is null), must not be faster, or crash.
    const hash = user?.password ?? (await this.dummyHash);
    const isPasswordValid = await bcrypt.compare(password, hash);

    if (!user || !user.password || !isPasswordValid) {
      return null;
    }

    return stripSensitive(user);
  }

  // ── Registration ──────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<SafeUser> {
    try {
      const user = await this.usersService.createUser(dto);
      return stripSensitive(user as User);
    } catch (err: any) {
      if (err?.code === PostgresErrorCode.UniqueViolation) {
        throw new HttpException(
          'A user with these credentials already exists',
           HttpStatus.BAD_REQUEST,
        );
      }
      throw new InternalServerErrorException('Registration failed');
    }
  }

  // ── Cookie builders — single source of truth ──────────────────────────────

  // Not async — no await inside, returns value directly
  getCookieWithJwtAccessToken(user: User): AuthCookie {
    const payload: TokenPayload = {
      sub: user.id,
      phone: user.phoneNumber,
      role: user.role,
    };

    const secret = this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const expiresIn = this.configService.get<string>(
      'JWT_ACCESS_EXPIRY',
      '15m',
    );

    const token = this.jwtService.sign(payload, {
      secret,
      expiresIn: expiresIn as any,
    });

    return {
      name: 'access_token',
      value: token,
      options: {
        httpOnly: true,
        secure: this.isProd,
        sameSite: this.cookieSameSite,
        path: '/',
        maxAge: this.toMs(expiresIn),
      },
    };
  }

  getCookieWithJwtRefreshToken(user: User): AuthCookie & { rawToken: string } {
    const payload: RefreshTokenPayload = {
      sub: user.id,
      phone: user.phoneNumber,
      role: user.role,
      tokenFamily: uuid(),
    };

    const secret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const expiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRY',
      '30d',
    );

    const token = this.jwtService.sign(payload, {
      secret,
      expiresIn: expiresIn as any,
    });

    return {
      name: 'refresh_token',
      value: token,
      rawToken: token,
      options: {
        httpOnly: true,
        secure: this.isProd,
        sameSite: this.cookieSameSite,
        path: '/',
        maxAge: this.toMs(expiresIn),
      },
    };
  }

  getCookiesForLogOut(): AuthCookie[] {
    return [
      {
        name: 'access_token',
        value: '',
        options: {
          httpOnly: true,
          secure: this.isProd,
          sameSite: this.cookieSameSite,
          path: '/',
          maxAge: 0,
        },
      },
      {
        name: 'refresh_token',
        value: '',
        options: {
          httpOnly: true,
          secure: this.isProd,
          sameSite: this.cookieSameSite,
          path: '/',
          maxAge: 0,
        },
      },
    ];
  }

  // ── Token lifecycle ───────────────────────────────────────────────────────

  async issueTokens(user: User, res: Response): Promise<void> {
    const accessCookie = this.getCookieWithJwtAccessToken(user);
    const refreshCookie = this.getCookieWithJwtRefreshToken(user);

    // Store hashed refresh token — never the raw value
    await this.usersService.setCurrentRefreshToken(
      user.id,
      refreshCookie.rawToken,
    );

    res.cookie(accessCookie.name, accessCookie.value, accessCookie.options);
    res.cookie(refreshCookie.name, refreshCookie.value, refreshCookie.options);
  }

  async revokeTokens(userId: string, res: Response): Promise<void> {
    await this.usersService.removeRefreshToken(userId);

    const logoutCookies = this.getCookiesForLogOut();
    for (const c of logoutCookies) {
      res.cookie(c.name, c.value, c.options);
    }
  }

  async updateLastLogin(userId: string, timestamp: Date): Promise<void> {
    await this.usersService.updateLastLogin(userId, timestamp);
  }

  async loginWithCode(
    phone: string,
    code: string,
    res: Response,
  ): Promise<{ user: SafeUser; requiresPasswordSetup: boolean }> {
    // A malformed number says nothing about any account, so it can have its own message.
    const normalizedPhone = tryNormalizeMobilePhone(phone);
    if (!normalizedPhone) {
      throw new BadRequestException('Invalid phone number.');
    }

    const fail = () => new UnauthorizedException(LOGIN_CODE_FAILURE_MESSAGE);

    const user = await this.usersService.findByPhoneNumber(normalizedPhone);

    if (
      !user ||
      user.password || // this account signs in with its password
      !user.loginCodeHash ||
      !user.loginCodeExpiresAt ||
      user.loginCodeExpiresAt.getTime() <= Date.now() ||
      user.loginCodeAttempts >= MAX_LOGIN_CODE_ATTEMPTS
    ) {
      throw fail();
    }

    // normalizeLoginCode makes "abcd-efgh", " ABCD EFGH " and "ABCDEFGH" the same code.
    const submittedHash = hashLoginCode(normalizeLoginCode(code));

    if (!this.safeEqual(submittedHash, user.loginCodeHash)) {
      await this.usersService.recordLoginCodeFailure(user.id);
      throw fail();
    }

    // Atomic single use: only one concurrent request can consume the code.
    const consumed = await this.usersService.consumeLoginCode(
      user.id,
      submittedHash,
    );

    if (!consumed) {
      throw fail();
    }

    await this.issueTokens(user, res);
    await this.updateLastLogin(user.id, new Date());

    return {
      user: stripSensitive(user),
      requiresPasswordSetup: true,
    };
  }

  async setPassword(userId: string, password: string): Promise<void> {
    const user = await this.usersService.getById(userId);

    if (user.password) {
      throw new ConflictException('Password is already set');
    }

    const hash = await bcrypt.hash(password, 12);
    await this.usersService.setPasswordHash(user.id, hash);

    // Clear any residual login code state.
    await this.usersService.clearLoginCode(user.id);
  }

  // ── Helper functions ───────────────────────────────────────────────────────

  private safeEqual(a: string, b: string): boolean {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
  }

  private toMs(duration: string): number {
    const unit = duration.slice(-1);
    const value = parseInt(duration.slice(0, -1), 10);
    const map: Record<string, number> = {
      s: 1_000,
      m: 60_000,
      h: 3_600_000,
      d: 86_400_000,
    };
    return (map[unit] ?? 60_000) * value;
  }
}
