import { Type } from 'class-transformer';
import {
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
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  dispatchDate!: string;

  @IsEnum(DispatchPurpose)
  purpose!: DispatchPurpose;

  @IsOptional()
  @IsUUID()
  saleId?: string | null;

  @IsOptional()
  @IsUUID()
  buyerId?: string | null;

  @IsOptional()
  @IsUUID()
  destinationFarmId?: string | null;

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
  @ValidateNested({ each: true })
  @Type(() => DispatchLineDto)
  lines!: DispatchLineDto[];
}
