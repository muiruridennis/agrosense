import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  Matches,
  MaxLength,
  ValidateNested,
  IsBoolean,
  ArrayMaxSize,
  IsArray,
} from 'class-validator';

import { Type } from 'class-transformer';
import { EggCollectionDto } from './egg-collection.dto';
import { GrowthRecordDto } from './growth-record.dto';
import { FlockRecordConsumptionInputDto } from './flock-record-consumption-input.dto';

export class UpdateFlockRecordDto {
  /** Strictly YYYY-MM-DD; real-date and not-in-future checks live in the service. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'recordDate must be in YYYY-MM-DD format',
  })
  @IsOptional()
  recordDate?: string;

  // ─── POPULATION ───────────────────────────────────────────────────────

  @IsInt()
  @Min(0)
  @IsOptional()
  mortalityCount?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  cullingCount?: number;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  cullingReason?: string;

  // ─── FEED ─────────────────────────────────────────────────────────────

  @IsNumber()
  @Min(0)
  @IsOptional()
  feedConsumedKg?: number;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  feedType?: string;

  // ─── INVENTORY CONSUMPTION ────────────────────────────────────────────

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => FlockRecordConsumptionInputDto)
  @IsOptional()
  consumptions?: FlockRecordConsumptionInputDto[];

  // ─── WATER ────────────────────────────────────────────────────────────

  @IsNumber()
  @Min(0)
  @IsOptional()
  waterConsumedLitres?: number;

  // ─── EGGS (layers / kienyeji) ────────────────────────────────────────

  @ValidateNested()
  @Type(() => EggCollectionDto)
  @IsOptional()
  eggCollection?: EggCollectionDto;

  // ─── GROWTH / WEIGHT (layers / broilers / kienyeji) ───────────────────

  @ValidateNested()
  @Type(() => GrowthRecordDto)
  @IsOptional()
  growthRecord?: GrowthRecordDto;

  // ─── HEALTH ───────────────────────────────────────────────────────────

  @IsInt()
  @Min(0)
  @IsOptional()
  sickCount?: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  healthNotes?: string;

  // ─── ENVIRONMENT ───────────────────────────────────────────────────────

  @IsNumber()
  @Min(-10)
  @Max(50)
  @IsOptional()
  houseTemperatureCelsius?: number;

  // ─── NOTES ─────────────────────────────────────────────────────────────

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  notes?: string;

  /**
   * Save the edit and submit for review in a single request ("Save &
   * resubmit"). Ignored for approved records. Omit (or false) to save as a
   * draft.
   */
  @IsBoolean()
  @IsOptional()
  submit?: boolean;
}
