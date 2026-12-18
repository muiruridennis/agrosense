import { Type } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  MortalityCause,
  SymptomTag,
} from '../enums/health.enums';

export class MortalityBreakdownItemDto {
  @IsEnum(MortalityCause)
  cause!: MortalityCause;

  @IsInt()
  @Min(1)
  count!: number;
}
const SYMPTOM_MAX = 20;

/**
 * PUT semantics per field:
 * omitted = unchanged, [] = clear.
 *
 * Whatever part of the record's mortalityCount is not broken down is
 * "cause unknown" — the worker never has to say so.
 */
export class UpsertHealthObservationDto {
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(SYMPTOM_MAX)
  @IsEnum(SymptomTag, { each: true })
  symptomTags?: SymptomTag[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => MortalityBreakdownItemDto)
  mortalityBreakdown?: MortalityBreakdownItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  behaviourNotes?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  photoUrls?: string[];
}

