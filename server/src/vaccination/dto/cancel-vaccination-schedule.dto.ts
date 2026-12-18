import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelVaccinationScheduleDto {
  /** Optional so existing clients that send no body keep working. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
