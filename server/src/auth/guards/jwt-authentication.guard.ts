// import { Injectable } from '@nestjs/common';
// import { AuthGuard } from '@nestjs/passport';

// @Injectable()
// export class JwtAuthenticationGuard extends AuthGuard('jwt') {}

// auth/guards/jwt-authentication.guard.ts
//
// MERGE NOTE: this replaces your existing guard assuming it is a plain
// `extends AuthGuard('jwt')`. If yours has extra logic, keep it and add only the
// constructor and the handleRequest override below.

import { ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type { User } from '../../users/entities/user.entity';
import { ALLOW_WITHOUT_PASSWORD } from '../decorators/allow-without-password.decorator';

/** Machine-readable reason in the 403 body, for the frontend to redirect on. */
export const PASSWORD_SETUP_REQUIRED = 'PASSWORD_SETUP_REQUIRED';

@Injectable()
export class JwtAuthenticationGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  handleRequest<TUser = User>(
    err: unknown,
    user: unknown,
    info: unknown,
    context: ExecutionContext,
    status?: unknown,
  ): TUser {
    // Throws 401 when the token is missing, expired or invalid.
    const authenticated = super.handleRequest(err, user, info, context, status) as User;

    const allowed = this.reflector.getAllAndOverride<boolean>(ALLOW_WITHOUT_PASSWORD, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Decided from the user row loaded for THIS request, never from a token claim:
    // an old token cannot outlive the state, and a hand-made one cannot lie.
    // (No password loaded also lands here, so a strategy that forgets to load it
    // fails loudly in development instead of silently disabling the check.)
    if (!allowed && !authenticated.password) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'Forbidden',
        code: PASSWORD_SETUP_REQUIRED,
        message: 'Set a password to continue.',
      });
    }
    return authenticated as unknown as TUser;
  }
}