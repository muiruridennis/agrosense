import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { VaccinationStatus } from '../enums/vaccination-status.enum';

/** Both filters are optional: with none, the lists behave exactly as before. */
export class ScheduleListQueryDto {
  @IsOptional()
  @IsEnum(VaccinationStatus)
  status?: VaccinationStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}

export class RecordListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}
