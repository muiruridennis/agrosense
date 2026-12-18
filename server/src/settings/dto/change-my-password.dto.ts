import { IsString, MinLength, MaxLength, Matches } from 'class-validator';

/**
 * Password change (not reset).
 *
 * Reset = "I forgot my password" — no current password required, goes through
 *         email/SMS flow. Handled by password-reset module.
 * Change = "I remember my password, give me a new one" — current password
 *          required to prove identity. Handled here.
 *
 * Rules MUST match what registration enforces. If registration requires
 * 8+ chars with upper/lower/digit, this must too, or a user could change
 * their password to something they wouldn't have been allowed to register with.
 */
export class ChangeMyPasswordDto {
  @IsString()
  @MinLength(1, { message: 'Current password is required' })
  currentPassword!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128, { message: 'Password must be at most 128 characters' })
  @Matches(/[A-Z]/, { message: 'Password must contain an uppercase letter' })
  @Matches(/[a-z]/, { message: 'Password must contain a lowercase letter' })
  @Matches(/[0-9]/, { message: 'Password must contain a number' })
  newPassword!: string;
}