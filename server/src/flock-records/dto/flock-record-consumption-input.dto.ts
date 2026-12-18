import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

/** One stock item and the quantity used by this flock on this record date. */
export class FlockRecordConsumptionInputDto {
  @IsUUID()
  itemId!: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  quantity!: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}
