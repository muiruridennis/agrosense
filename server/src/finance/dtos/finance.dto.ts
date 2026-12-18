import { Type } from 'class-transformer';
import {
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
import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CostCategory } from '../enums/cost-category.enum';
import { RevenueCategory } from '../enums/revenue-category.enum';
import { FinanceUnit, PaymentMethod } from '../enums/finance.enums';

// ──────────────────────────────────────────────────────────────────────────
// Entries (costs and revenue share one shape)
// ──────────────────────────────────────────────────────────────────────────

/** Optional: record the payment together with the entry ("sold, paid by M-Pesa"). */
export class PayNowDto {
  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  /** Defaults to the full amount. Use a smaller figure for a deposit. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount?: number;

  /** Defaults to the entry date. */
  @IsOptional()
  @IsDateString()
  paidDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;
}

abstract class LedgerEntryFields {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  description!: string;

  @IsDateString()
  entryDate!: string;

  /** With unitPrice, the server computes the total. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity?: number;

  @IsOptional()
  @IsEnum(FinanceUnit)
  unit?: FinanceUnit;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @IsPositive()
  unitPrice?: number;

  /**
   * Only for lump sums (no quantity x price). If quantity and unitPrice are both
   * given the server computes the total and only uses this to catch typos.
   */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(1_000_000_000)
  totalAmount?: number;

  /** Credit terms: when payment is due. */
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsUUID()
  relatedFlockId?: string | null;

  /** Supplier (costs) or buyer (revenue). */
  @IsOptional()
  @IsString()
  @MaxLength(150)
  counterparty?: string;

  /** Invoice number (costs) or receipt number (revenue). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  documentNumber?: string;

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

export class CreateCostEntryDto extends LedgerEntryFields {
  @IsEnum(CostCategory)
  category!: CostCategory;
}

export class CreateRevenueEntryDto extends LedgerEntryFields {
  @IsEnum(RevenueCategory)
  category!: RevenueCategory;

  /**
   * Who bought. Required when the sale is not fully paid at the time of sale
   * (a credit sale). When set, `counterparty` is filled from the buyer's name.
   */
  @IsOptional()
  @IsUUID()
  buyerId?: string;
}

export class UpdateCostEntryDto extends PartialType(
  OmitType(CreateCostEntryDto, ['payment', 'clientRequestId'] as const),
) {}

export class UpdateRevenueEntryDto extends PartialType(
  OmitType(CreateRevenueEntryDto, [
    'payment',
    'clientRequestId',
    'buyerId', // the buyer of a recorded sale is fixed: void and re-record instead
  ] as const),
) {}

export type CreateLedgerDto = CreateCostEntryDto | CreateRevenueEntryDto;
export type UpdateLedgerDto = UpdateCostEntryDto | UpdateRevenueEntryDto;

// ──────────────────────────────────────────────────────────────────────────
// Payments
// ──────────────────────────────────────────────────────────────────────────

export class RecordPaymentDto {
  /** Exactly one of costEntryId / revenueEntryId. */
  @IsOptional()
  @IsUUID()
  costEntryId?: string;

  @IsOptional()
  @IsUUID()
  revenueEntryId?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsDateString()
  paidDate!: string;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  /** M-Pesa code or bank reference. Rejected if already recorded for this farm. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsUUID()
  clientRequestId?: string;
}

export class VoidDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  reason!: string;
}

// ──────────────────────────────────────────────────────────────────────────
// Settings and budgets
// ──────────────────────────────────────────────────────────────────────────

export class UpdateFinanceSettingsDto {
  /** Cash, M-Pesa and bank balance combined, on the opening date. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-1_000_000_000)
  @Max(1_000_000_000)
  openingCashBalance!: number;

  @IsDateString()
  openingBalanceDate!: string;
}

export class UpsertBudgetDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1_000_000_000)
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}