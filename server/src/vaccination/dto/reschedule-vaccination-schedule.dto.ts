import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class RescheduleVaccinationScheduleDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'scheduledDate must be in YYYY-MM-DD format',
  })
  scheduledDate: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
