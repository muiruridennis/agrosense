import { IsOptional, IsString, Length, Matches } from 'class-validator';

/**
 * What a user can change about their own profile.
 *
 * Deliberately excludes:
 *   - email      → requires a verification flow (doesn't exist yet)
 *   - role       → admin-only
 *   - password   → separate endpoint /settings/me/password
 *   - phone      → requires SMS verification flow
 *
 * If UpdateUserDto is broad (it is — admin DTO), this narrows it to what
 * a self-service profile update can actually touch.
 */
export class UpdateMyProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 100, { message: 'Name must be 2–100 characters' })
  fullName?: string;

  @IsOptional()
  @IsString()
  @Length(2, 10)
  @Matches(/^[a-z]{2,10}$/i, {
    message: 'Preferred language must be a valid code like en or sw',
  })
  preferredLanguage?: string;
}