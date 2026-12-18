// auth/decorators/allow-without-password.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const ALLOW_WITHOUT_PASSWORD = 'allowWithoutPassword';

/**
 * Marks a route as usable by a signed-in user who has NOT set a password yet
 * (someone who logged in with a one-time code). Everything else is refused with
 * 403 PASSWORD_SETUP_REQUIRED. Use it only for: finishing setup, reading who
 * you are, and signing out.
 */
export const AllowWithoutPassword = () => SetMetadata(ALLOW_WITHOUT_PASSWORD, true);