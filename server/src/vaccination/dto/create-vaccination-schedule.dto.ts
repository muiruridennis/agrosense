import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * `targetBirds` and `vaccinatedBirds` were removed: the old DTO accepted
 * them and the service ignored them, so a client could believe it had set
 * a target. The target is always the flock's population at creation, and
 * coverage is always derived from records.
 */
export class CreateVaccinationScheduleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  vaccineName: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  targetDisease?: string;

  /** A calendar DAY, strictly YYYY-MM-DD. Past dates are allowed (back-filling). */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'scheduledDate must be in YYYY-MM-DD format',
  })
  scheduledDate: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  recommendedAgeWeeks?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
