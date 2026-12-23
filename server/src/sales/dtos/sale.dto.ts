import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { SaleCategory, SalePaymentMethod, SaleUnit } from '../enums/sale.enums';
import { MAX_SALE_LINES } from '../utils/sale-calc';

export class SaleLineDto {
  /** Existing line id when updating; omitted for a new line. */
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  description!: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  @Max(1_000_000_000)
  quantity!: number;

  @IsEnum(SaleUnit)
  unit!: SaleUnit;

  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1_000_000_000)
  unitPrice!: number;

  /** Inventory item this line sells. Dispatch uses this to issue stock. */
  @IsOptional()
  @IsUUID()
  stockItemId?: string;
}

/** Optional: record the payment together with the sale ("sold, paid by M-Pesa"). */
export class PayNowDto {
  @IsEnum(SalePaymentMethod)
  method!: SalePaymentMethod;

  /** Defaults to the full total. Use a smaller figure for a deposit. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount?: number;

  /** Defaults to the sale date. */
  @IsOptional()
  @IsDateString()
  paidDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;
}

export class CreateSaleDto {
  @IsDateString()
  saleDate!: string;

  @IsEnum(SaleCategory)
  category!: SaleCategory;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_SALE_LINES)
  @ValidateNested({ each: true })
  @Type(() => SaleLineDto)
  lines!: SaleLineDto[];

  /**
   * Required when the sale is not fully paid now (a credit sale). Optional
   * for a fully paid walk-in sale.
   */
  @IsOptional()
  @IsUUID()
  buyerId?: string;

  /** Credit terms: when payment is due. Ignored for a fully paid sale. */
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  /** The total the client displayed. Only used to catch typos (off by more than KES 1). */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  expectedTotal?: number;

  /** A number from a paper receipt book. Leave out to get the next automatic one. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  receiptNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PayNowDto)
  payment?: PayNowDto;

  /** Generate a UUID per form submit; retrying the same request is then safe. */
  @IsOptional()
  @IsUUID()
  clientRequestId?: string;
}

/**
 * The buyer of a recorded sale is fixed (void and re-record instead), and so
 * are the receipt number and payments. Lines replace the whole set.
 */
export class UpdateSaleDto {
  @IsOptional()
  @IsDateString()
  saleDate?: string;

  @IsOptional()
  @IsEnum(SaleCategory)
  category?: SaleCategory;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_SALE_LINES)
  @ValidateNested({ each: true })
  @Type(() => SaleLineDto)
  lines?: SaleLineDto[];

  /** Typo check for `lines`. Not allowed without `lines`. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  expectedTotal?: number;

  /** null clears it (only valid for a fully paid sale). */
  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class VoidSaleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  reason!: string;
}
