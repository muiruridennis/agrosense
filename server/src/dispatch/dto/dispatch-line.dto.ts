import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

/** See CreateDispatchLineInput: sale lines send saleLineId + saleQuantity, others send stockItemId + quantity. */
export class DispatchLineDto {
  @IsOptional()
  @IsUUID()
  stockItemId?: string | null;

  @IsOptional()
  @IsUUID()
  saleLineId?: string | null;

  /** In the stock item's own unit (non-sale lines). */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(99999999999.999)
  quantity?: number | null;

  /** In the sale line's unit, e.g. trays (sale lines). */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(99999999999.999)
  saleQuantity?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string | null;
}
