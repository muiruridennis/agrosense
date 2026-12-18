import { Type } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  DiagnosisSourceType,
  IncidentSeverity,
  IncidentStatus,
  SuspectedCategory,
  TaskStatus,
} from '../enums/health.enums';

export class CreateIncidentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsEnum(IncidentSeverity)
  severity!: IncidentSeverity;

  @IsOptional()
  @IsEnum(SuspectedCategory)
  suspectedCategory?: SuspectedCategory;

  /** Required unless `fromAlertId` supplies the flock. */
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(20)
  @IsUUID('all', { each: true })
  flockIds?: string[];

  @IsOptional()
  @IsUUID()
  fromAlertId?: string;

  /** Client-generated; retrying with the same value returns the same incident. */
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{8,64}$/)
  clientRequestId?: string;
}

export class TransitionIncidentDto {
  /** CONFIRMED and CLOSED have their own endpoints (they need extra data). */
  @IsEnum(IncidentStatus)
  to!: IncidentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RecordDiagnosisDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  diagnosis!: string;

  @IsEnum(DiagnosisSourceType)
  sourceType!: DiagnosisSourceType;

  /** The vet, clinic or laboratory that made the call. Mandatory. */
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  sourceName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CloseIncidentDto {
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  outcome!: string;

  /** Cancel still-open tasks instead of blocking closure. */
  @IsOptional()
  @IsBoolean()
  cancelOpenTasks?: boolean;
}

export class ReopenIncidentDto {
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}

export class AddIncidentNoteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  message!: string;

  /** Records that a vet / animal-health officer was contacted. */
  @IsOptional()
  @IsBoolean()
  vetContacted?: boolean;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{8,64}$/)
  clientRequestId?: string;
}

export class AddIncidentFlocksDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @ArrayMaxSize(20)
  @IsUUID('all', { each: true })
  flockIds!: string[];
}

export class CreateIncidentTaskDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsUUID()
  assignedToId?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class UpdateIncidentTaskDto {
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsUUID()
  assignedToId?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class IncidentListQueryDto {
  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;

  @IsOptional()
  @IsEnum(IncidentSeverity)
  severity?: IncidentSeverity;

  @IsOptional()
  @IsUUID()
  flockId?: string;

  /** true = anything not CLOSED */
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  openOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(5)
  @IsEnum(IncidentStatus, { each: true })
  statuses?: IncidentStatus[];
}
