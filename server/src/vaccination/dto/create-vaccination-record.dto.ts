import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { VaccinationRoute } from '../enums/vaccination-route.enum';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class CreateVaccinationRecordDto {
  @IsOptional()
  @IsUUID()
  scheduleId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  vaccineName: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  targetDisease?: string;

  /**
   * A calendar DAY, strictly YYYY-MM-DD, never in the future. (A full ISO
   * timestamp used to pass @IsDateString.) Whether it is a real date and
   * not after today on the farm's calendar is checked in the service.
   */
  @Matches(DAY, { message: 'vaccinationDate must be in YYYY-MM-DD format' })
  vaccinationDate: string;

  /** Free text — "0.5ml", "2 drops". Stored exactly as entered; never suggested. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  dose?: string;

  @IsEnum(VaccinationRoute)
  route: VaccinationRoute;

  @IsInt()
  @Min(1)
  @Max(1_000_000)
  birdsVaccinated: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  batchNumber?: string;

  @IsOptional()
  @Matches(DAY, { message: 'expiryDate must be in YYYY-MM-DD format' })
  expiryDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  administeredBy?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  /** Client-generated. Retrying with the same value returns the original record. */
  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]{8,64}$/, {
    message: 'clientRequestId must be 8–64 letters, digits, - or _',
  })
  clientRequestId?: string;
}
