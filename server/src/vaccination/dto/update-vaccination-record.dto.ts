import {
  IsEnum,
  IsInt,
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

export class UpdateVaccinationRecordDto {
  /** null un-links the record from its schedule. */
  @IsOptional()
  @IsUUID()
  scheduleId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  vaccineName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  targetDisease?: string | null;

  @IsOptional()
  @Matches(DAY, { message: 'vaccinationDate must be in YYYY-MM-DD format' })
  vaccinationDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  dose?: string;

  @IsOptional()
  @IsEnum(VaccinationRoute)
  route?: VaccinationRoute;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  birdsVaccinated?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  batchNumber?: string | null;

  @IsOptional()
  @Matches(DAY, { message: 'expiryDate must be in YYYY-MM-DD format' })
  expiryDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  administeredBy?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}
