import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { DispatchPurpose } from '../enums/dispatch.enums';
import { DispatchLineDto } from './dispatch-line.dto';

export class CreateDispatchDto {
  /** Planned date, YYYY-MM-DD. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dispatchDate must look like 2026-12-18' })
  dispatchDate!: string;

  @IsEnum(DispatchPurpose)
  purpose!: DispatchPurpose;

  /** Required for SALE, not allowed otherwise. */
  @IsOptional()
  @IsUUID()
  saleId?: string | null;

  /** Who receives the goods. For a sale it defaults to the buyer. */
  @IsOptional()
  @IsString()
  @MaxLength(150)
  recipientName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  recipientPhone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  destinationLocation?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @IsOptional()
  @IsUUID()
  clientRequestId?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => DispatchLineDto)
  lines!: DispatchLineDto[];
}
