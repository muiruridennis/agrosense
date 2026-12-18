import { IsString, Matches } from 'class-validator';

export class RequestPhoneChangeDto {
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, {
    message: 'Phone must be in E.164 format (e.g. +254712345678)',
  })
  newPhone!: string;
}