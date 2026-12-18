import { Transform, Type } from 'class-transformer';

import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  AlertSeverity,
  AlertStatus,
} from '../enums/health.enums';

export class DismissAlertDto {
  /** Required: "why is this noise?" is what lets us tune the rules. */
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  reason!: string;
}

export class AlertListQueryDto {
  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;

  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @IsOptional()
  @IsUUID()
  flockId?: string;

  /** Owners/managers only: include shadow-mode alerts for rule validation. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeShadow?: boolean;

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
}