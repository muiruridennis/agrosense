import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dtos/auth.dto';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { JwtAuthenticationGuard } from './guards/jwt-authentication.guard';
import type { RequestWithUser } from './interfaces/request-with-user.interface';
import { AuthGuard } from '@nestjs/passport';
import { EmailVerificationService } from '../email-verification/email-verification.service';
import { SetPasswordDto } from './dtos/set-password.dto';
import { LoginWithCodeDto } from './dtos/login-with-code.dto';
import { stripSensitive } from './sanitize-user';
import { AllowWithoutPassword } from './decorators/allow-without-password.decorator';

@UseInterceptors(ClassSerializerInterceptor)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  // POST /auth/register
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.authService.register(dto);
    await this.emailVerificationService.sendVerificationLink(dto.email);
    return user;
  }

  // POST /auth/login
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('custom-local'))
  // @UseGuards(LocalAuthenticationGuard)
  async login(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user } = req;
    await this.authService.issueTokens(user, res);
    await this.authService.updateLastLogin(user.id, new Date());
    return stripSensitive(user);
  }

  // POST /auth/logout
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthenticationGuard)
  @AllowWithoutPassword()  // ← ADD


  async logout(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.revokeTokens(req.user.id, res);
    // TransformInterceptor wraps → { success: true, data: { message }, timestamp }
    return { message: 'Successfully logged out' };
  }

  // GET /auth/currentuser
  @Get('currentuser')
  @UseGuards(JwtAuthenticationGuard)
  @AllowWithoutPassword()  // ← ADD

  getCurrentUser(@Req() req: RequestWithUser) {
    // Also strips the login-code hash/expiry/attempts, not just password + refresh token.
    return stripSensitive(req.user);
  }

  // GET /auth/refresh
  @Get('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtRefreshGuard)
  async refresh(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.issueTokens(req.user, res);
    return stripSensitive(req.user);
  }
  @Post('login-with-code')
  @HttpCode(HttpStatus.OK)
  async loginWithCode(
    @Body() dto: LoginWithCodeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.loginWithCode(dto.phone, dto.code, res);
  }

  @Post('set-password')
  @UseGuards(JwtAuthenticationGuard)
  @AllowWithoutPassword()  // ← ADD

  async setPassword(@Body() dto: SetPasswordDto, @Req() req: RequestWithUser) {
    await this.authService.setPassword(req.user.id, dto.password);
    return { success: true };
  }
}