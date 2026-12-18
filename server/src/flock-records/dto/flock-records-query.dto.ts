// flock-records/dtos/flock-records-query.dto.ts
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { RecordStatus } from '../enums/record-status.enum';

export const FARM_RECORDS_DEFAULT_LIMIT = 25;
export const FARM_RECORDS_MAX_LIMIT = 100;
export const FLOCK_RECORDS_MAX_LIMIT = 1000;

/**
 * Optional filters for the existing per-flock list. Every field is optional,
 * so `GET /farms/:farmId/flocks/:flockId/records` with no query string
 * behaves exactly as before (full array, newest first).
 */
export class FlockRecordsFilterDto {
  @IsEnum(RecordStatus)
  @IsOptional()
  status?: RecordStatus;

  /** Inclusive, YYYY-MM-DD */
  @IsDateString()
  @IsOptional()
  from?: string;

  /** Inclusive, YYYY-MM-DD */
  @IsDateString()
  @IsOptional()
  to?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(FLOCK_RECORDS_MAX_LIMIT)
  @IsOptional()
  limit?: number;
}

/** Filters + pagination for the farm-wide list. */
export class FarmFlockRecordsQueryDto {
  @IsEnum(RecordStatus)
  @IsOptional()
  status?: RecordStatus;

  @IsUUID()
  @IsOptional()
  flockId?: string;

  @IsUUID()
  @IsOptional()
  houseId?: string;

  /** Only records authored by this user ("my records" view) */
  @IsUUID()
  @IsOptional()
  createdById?: string;

  /** Inclusive, YYYY-MM-DD */
  @IsDateString()
  @IsOptional()
  from?: string;

  /** Inclusive, YYYY-MM-DD */
  @IsDateString()
  @IsOptional()
  to?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(FARM_RECORDS_MAX_LIMIT)
  @IsOptional()
  limit?: number;

  /** By recordDate. Defaults to newest first. */
  @IsIn(['asc', 'desc'])
  @IsOptional()
  order?: 'asc' | 'desc';
}

/**
 * `date` is required and has no server-side default on purpose: the
 * server's "today" can differ from the farm's (Nairobi is UTC+3), so the
 * client — which knows the farmer's local day — says which day to check.
 */
export class MissingRecordsQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;
}