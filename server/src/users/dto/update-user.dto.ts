import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(2, 100)
  fullName?: string;

  @IsOptional()
  @IsEmail()
  email?: string | null;

  @IsOptional()
  @IsString()
  @Length(2, 10)
  @Matches(/^[a-z]{2,10}$/i, {
    message: 'preferredLanguage must be a valid language code like en or sw',
  })
  preferredLanguage?: string;
}

export class UpdatePhoneDto {
  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, {
    message: 'Phone must be in E.164 format e.g. +254712345678',
  })
  phoneNumber?: string | null;
}
