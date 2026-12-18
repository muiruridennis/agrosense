import {
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class ConfirmAcknowledgementDto {
  /** The 6-digit code the buyer received by SMS and read out. */
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code!: string;
}

export class ManualAcknowledgementDto {
  /** What backs this up, e.g. "Signed paper copy kept in receipt book". */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
