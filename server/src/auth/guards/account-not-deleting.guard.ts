import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

/**
 * Blocks requests from users whose account is scheduled for deletion.
 *
 * Applied globally (via APP_GUARD) so we don't have to add it to every
 * controller. The ONLY endpoints a pending-deletion user can hit are:
 *   - POST /settings/me/cancel-deletion
 *   - POST /auth/logout
 *   - GET /settings/me (so they can see their deletion date)
 *
 * They CANNOT log in to a fresh session (login is unauthenticated, so this
 * guard doesn't run on it — see AuthController for that handling).
 */
@Injectable()
export class AccountNotDeletingGuard implements CanActivate {
  private readonly ALLOWED_PATHS = new Set([
    '/settings/me/cancel-deletion',
    '/auth/logout',
    '/settings/me',
  ]);

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const user = req.user;

    if (!user) return true; // unauthenticated — some other guard handles it

    if (!user.deletionRequestedAt || user.deletedAt) {
      return true; // no deletion pending, or already deleted (shouldn't have a session)
    }

    // Normalize path — strip trailing slash, method-aware
    const path = req.route?.path ?? req.url ?? '';
    const normalized = path.replace(/\/$/, '');

    if (this.ALLOWED_PATHS.has(normalized)) {
      return true;
    }

    throw new ForbiddenException({
      statusCode: 403,
      message:
        'Your account is scheduled for deletion. Log in again to cancel.',
      error: 'ACCOUNT_PENDING_DELETION',
      deletionRequestedAt: user.deletionRequestedAt,
    });
  }
}