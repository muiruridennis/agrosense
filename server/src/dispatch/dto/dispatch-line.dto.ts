import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class DispatchLineDto {
  @IsUUID()
  stockItemId!: string;

  @IsOptional()
  @IsUUID()
  saleLineId?: string | null;

  @IsString()
  @MaxLength(150)
  productNameSnapshot!: string;

  @IsString()
  @MaxLength(30)
  unitSnapshot!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(99999999999.999)
  quantity!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(99999999999.999)
  saleQuantity?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  saleUnitSnapshot?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string | null;
}
