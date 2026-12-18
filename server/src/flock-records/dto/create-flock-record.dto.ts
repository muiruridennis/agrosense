import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  Matches,
  MaxLength,
  ValidateNested,
  ArrayMaxSize,
  IsArray,
} from 'class-validator';

import { Type } from 'class-transformer';
import { EggCollectionDto } from './egg-collection.dto';
import { GrowthRecordDto } from './growth-record.dto';

import { FlockRecordConsumptionInputDto } from './flock-record-consumption-input.dto';
export class CreateFlockRecordDto {
  /**
   * A calendar DAY, strictly YYYY-MM-DD. A full ISO timestamp used to pass
   * @IsDateString() and then blow up as an Invalid Date in the service.
   * Whether it is a real date and not in the future is checked in the
   * service (assertRecordDateAllowed), against the farm's calendar.
   */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'recordDate must be in YYYY-MM-DD format',
  })
  recordDate!: string;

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

  /**
   * Total feed used. Optional ONLY because a FEED line in `consumptions`
   * supplies it (the lines' total then wins and this number is ignored).
   * With no feed line it is required — the service says so if it's missing.
   */
  @IsNumber()
  @Min(0)
  @IsOptional()
  feedConsumedKg?: number;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  feedType?: string;

  // ─── WATER ────────────────────────────────────────────────────────────

  @IsNumber()
  @Min(0)
  @IsOptional()
  waterConsumedLitres?: number;

  // ─── INVENTORY CONSUMPTION ────────────────────────────────────────────

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => FlockRecordConsumptionInputDto)
  @IsOptional()
  consumptions?: FlockRecordConsumptionInputDto[];

  // ─── EGGS (layers / kienyeji) ────────────────────────────────────────

  @ValidateNested()
  @Type(() => EggCollectionDto)
  @IsOptional()
  eggCollection?: EggCollectionDto;

  // ─── GROWTH / WEIGHT (layers / broilers / kienyeji) ───────────────────
  // Not "broilerGrowth" — weight tracking isn't broiler-exclusive.
  // Which flock types may actually submit this is enforced in the
  // service (validateProductionData), not here — the DTO doesn't know
  // the flock's type.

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
