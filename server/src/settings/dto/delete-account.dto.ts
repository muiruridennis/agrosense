import { IsString, Equals, MinLength } from 'class-validator';

export class DeleteAccountDto {
  @IsString()
  @MinLength(1, { message: 'Password is required' })
  password!: string;

  /** User must type "DELETE" — prevents accidental deletion. */
  @IsString()
  @Equals('DELETE', { message: 'Type DELETE to confirm account deletion' })
  confirmation!: string;
}