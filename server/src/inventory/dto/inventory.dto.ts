import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { LotAllocation } from '../entities/stock-lot.entity';
import {
  StockAdjustmentReason,
  StockAlertSeverity,
  StockAlertStatus,
  StockAlertType,
  StockCategory,
  StockConsumptionSource,
  StockLotSource,
  StockStatus,
  StockUnit,
} from '../enums/stock.enums';
import { UserReferenceDto } from '../../common/dto/user-reference.dto';
// Only the enum file is imported (not the Finance module), so Finance still
// depends on Inventory and not the other way round. It keeps the accepted
// methods identical to what Finance can record a payment with.
import { PaymentMethod } from '../../finance/enums/finance.enums';

// ──────────────────────────────────────────────────────────────────────────
// STOCK ITEM
// ──────────────────────────────────────────────────────────────────────────

export class CreateStockItemDto {
  @IsEnum(StockCategory)
  category!: StockCategory;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string; // "Layer Mash 16%", "Newcastle Vaccine (Lasota)"

  @IsString()
  @IsOptional()
  @MaxLength(200)
  description?: string;

  /** Tracking unit: consumption and thresholds are in this unit (e.g. kg, dose). */
  @IsEnum(StockUnit)
  unit!: StockUnit;

  /** Unit it is bought in (e.g. bag, vial). Omit if bought in the tracking unit. */
  @IsOptional()
  @IsEnum(StockUnit)
  purchaseUnit?: StockUnit | null;

  /** Tracking units per purchase unit (70 for a 70 kg bag). Required if units differ. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  @Max(1_000_000)
  unitsPerPurchaseUnit?: number;

  /** Reorder point, in tracking units. */
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  minStockLevel!: number;

  /** Target days of supply to hold. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(365)
  optimalStockDays!: number;

  /** Supplier lead time in days (default 3). */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  leadTimeDays?: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}

export class UpdateStockItemDto extends PartialType(CreateStockItemDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ──────────────────────────────────────────────────────────────────────────
// PURCHASE
// ──────────────────────────────────────────────────────────────────────────

export class QualityCheckDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  appearance?: string; // good, discoloured, mouldy

  @IsString()
  @IsOptional()
  @MaxLength(100)
  smell?: string; // normal, sour, off

  @IsString()
  @IsOptional()
  @MaxLength(100)
  moisture?: string; // normal, wet, dry

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsBoolean()
  passedQC?: boolean;
}

/** A payment made when the purchase is recorded (paid in cash, M-Pesa, …). */
export class PurchasePaymentDto {
  /** KES paid now. May be less than the total (a deposit); never more. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  /** M-Pesa code, cheque number, … */
  @IsString()
  @IsOptional()
  @MaxLength(100)
  reference?: string;

  /** Defaults to the purchase date. */
  @IsDateString()
  @IsOptional()
  paidDate?: string;
}

export class CreateStockPurchaseDto {
  @IsUUID()
  itemId!: string;

  @IsDateString()
  purchaseDate!: string;

  /** In PURCHASE units (e.g. 10 for ten 70 kg bags). */
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity!: number;

  /** KES per PURCHASE unit (e.g. price of one bag). */
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  costPerUnit!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  supplierName!: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  supplierPhone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  batchNumber?: string;

  @IsDateString()
  @IsOptional()
  expiryDate?: string;

  @IsDateString()
  @IsOptional()
  deliveryDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  invoiceNumber?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => QualityCheckDto)
  qualityCheck?: QualityCheckDto;

  /** Credit terms: the day payment is due. Omit for a purchase paid in full. */
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  /** Paid at the time of purchase. Omit for a purchase on credit. */
  @IsOptional()
  @ValidateNested()
  @Type(() => PurchasePaymentDto)
  payment?: PurchasePaymentDto;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}

// ──────────────────────────────────────────────────────────────────────────
// CONSUMPTION
// ──────────────────────────────────────────────────────────────────────────

export class CreateStockConsumptionDto {
  @IsUUID()
  itemId!: string;

  @IsDateString()
  consumptionDate!: string;

  /** In TRACKING units (e.g. kg of feed, doses of vaccine). */
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity!: number;

  @IsOptional()
  @IsUUID()
  flockId?: string;

  /** Defaults to 'manual'. */
  @IsOptional()
  @IsEnum(StockConsumptionSource)
  sourceType?: StockConsumptionSource;

  /** Operational record this stock was used for (requires a non-manual sourceType). */
  @IsOptional()
  @IsUUID()
  sourceId?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  consumptionReason?: string; // "Fed to flock", "Treatment", "Vaccination"

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}

// ──────────────────────────────────────────────────────────────────────────
// ADJUSTMENT
// ──────────────────────────────────────────────────────────────────────────

export class CreateStockAdjustmentDto {
  @IsUUID()
  itemId!: string;

  @IsDateString()
  adjustmentDate!: string;

  @IsEnum(StockAdjustmentReason)
  reason!: StockAdjustmentReason;

  /** Amount REMOVED (positive number), tracking units. For every reason except recount. */
  @ValidateIf(
    (o: CreateStockAdjustmentDto) => o.reason !== StockAdjustmentReason.RECOUNT,
  )
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity?: number;

  /** Physical count, tracking units. Recount only; the signed change is derived. */
  @ValidateIf(
    (o: CreateStockAdjustmentDto) => o.reason === StockAdjustmentReason.RECOUNT,
  )
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  countedQuantity?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string;
}

// ──────────────────────────────────────────────────────────────────────────
// MISC REQUEST BODIES
// ──────────────────────────────────────────────────────────────────────────

export class VoidStockRecordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  reason!: string;
}

export class ResolveStockAlertDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

// ──────────────────────────────────────────────────────────────────────────
// RESPONSES
// ──────────────────────────────────────────────────────────────────────────

export class CurrentStockDto {
  id!: string | null; // null until the item has had its first stock movement
  farmId!: string;
  itemId!: string;
  itemName!: string;
  category!: StockCategory;
  unit!: StockUnit;
  purchaseUnit!: StockUnit | null;
  unitsPerPurchaseUnit!: number;
  quantityOnHand!: number; // tracking units
  quantityInPurchaseUnits!: number; // e.g. 3.5 bags
  stockValue!: number; // KES
  lastUpdated!: Date | null;
  daysSupply!: number | null;
  estimatedRunoutDate!: string | null;
  status!: StockStatus;
  nearestExpiryDate!: string | null;
  nearestExpiryBatchNumber!: string | null;
  avgDailyConsumption!: number | null;
  avgDailyConsumption30Days!: number | null;
  minStockLevel!: number;
  optimalStockDays!: number;
  leadTimeDays!: number;
  isActive!: boolean;
}

export class StockStatusSummaryDto {
  totalItems!: number;
  adequateStock!: number;
  lowStock!: number;
  criticalStock!: number;
  excessStock!: number;
  unknownStatus!: number;
  totalStockValue!: number; // KES

  /** Batches expiring within 14 days or already expired (with stock left). */
  itemsNearingExpiry!: Array<{
    itemId: string;
    itemName: string;
    lotId: string;
    batchNumber: string | null;
    expiryDate: string;
    daysUntilExpiry: number; // negative = already expired
    quantityRemaining: number;
    unit: StockUnit;
  }>;

  itemsNeedingReorder!: Array<{
    itemId: string;
    itemName: string;
    currentStock: number;
    minLevel: number;
    daysSupply: number | null;
    unit: StockUnit;
  }>;
}

export class StockAlertDto {
  id!: string;
  farmId!: string;
  itemId!: string;
  itemName!: string;
  lotId!: string | null;
  alertType!: StockAlertType;
  message!: string;
  details!: string | null;
  severity!: StockAlertSeverity;
  alertStatus!: StockAlertStatus;
  acknowledgedAt!: Date | null;
  acknowledgedBy!: string | null;
  acknowledgedByActor!: UserReferenceDto | null;
  resolvedAt!: Date | null;
  resolutionNotes!: string | null;
  createdAt!: Date;
}

/** One row of the adjustments history screen. */
export class StockAdjustmentDto {
  id!: string;
  farmId!: string;
  itemId!: string;
  itemName!: string;
  category!: StockCategory;
  unit!: StockUnit;
  adjustmentDate!: string;
  reason!: StockAdjustmentReason;
  /** Signed, tracking units. Negative = stock removed. */
  quantityChange!: number;
  countedQuantity!: number | null; // recounts only
  totalCost!: number; // absolute KES value
  description!: string;
  /** Which batches the change came out of (or the surplus lot it created). */
  allocations!: LotAllocation[];
  recordedBy!: string | null;
  recordedByActor!: UserReferenceDto | null;
  createdAt!: Date;
  financePostedAt!: Date | null;
}

/** One row of the batches (lots) screen. */
export class StockLotDto {
  id!: string;
  farmId!: string;
  itemId!: string;
  itemName!: string;
  category!: StockCategory;
  unit!: StockUnit;
  sourceType!: StockLotSource;
  purchaseId!: string | null;
  supplierName!: string | null;
  invoiceNumber!: string | null;
  batchNumber!: string | null;
  receivedDate!: string;
  expiryDate!: string | null;
  daysUntilExpiry!: number | null; // negative = already expired
  isExpired!: boolean;
  quantityReceived!: number;
  quantityRemaining!: number;
  costPerBaseUnit!: number;
  remainingValue!: number; // KES
  createdAt!: Date;
}
