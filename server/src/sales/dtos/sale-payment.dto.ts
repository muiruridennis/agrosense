import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { SalePaymentMethod } from '../enums/sale.enums';

export class RecordSalePaymentDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsDateString()
  paidDate!: string;

  @IsEnum(SalePaymentMethod)
  method!: SalePaymentMethod;

  /** M-Pesa code or bank reference. Rejected if already recorded for this farm. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  /** Generate a UUID per form submit; retrying the same request is then safe. */
  @IsOptional()
  @IsUUID()
  clientRequestId?: string;
}
