import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  PrescriberType,
  TreatmentRoute,
  TreatmentStatus,
} from '../enums/health.enums';

/**
 * Withdrawal must be an explicit decision — exactly ONE of:
 *   • eggWithdrawalEndsOn and/or meatWithdrawalEndsOn
 *   • withdrawalUnknown: true   (flagged until someone resolves it)
 *   • noWithdrawalPeriod: true  (the label/vet says there is none)
 */
export class CreateTreatmentDto {
  @IsUUID()
  flockId!: string;

  @IsOptional()
  @IsUUID()
  incidentId?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  productName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  activeIngredient?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  dose?: string;

  @IsEnum(TreatmentRoute)
  route!: TreatmentRoute;

  @IsDateString()
  startDate!: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  birdsTreated?: number;

  @IsEnum(PrescriberType)
  prescriberType!: PrescriberType;

  /** Required for veterinarian / paraprofessional prescribers. */
  @IsOptional()
  @IsString()
  @MaxLength(150)
  prescriberName?: string;

  @IsOptional()
  @IsDateString()
  eggWithdrawalEndsOn?: string;

  @IsOptional()
  @IsDateString()
  meatWithdrawalEndsOn?: string;

  @IsOptional()
  @IsBoolean()
  withdrawalUnknown?: boolean;

  @IsOptional()
  @IsBoolean()
  noWithdrawalPeriod?: boolean;

  /** Where the withdrawal figure came from, e.g. "product label", "Dr Otieno". */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  withdrawalSource?: string;

  @IsOptional()
  @IsUUID()
  inventoryItemId?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  quantityUsed?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateTreatmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  dose?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  birdsTreated?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  prescriberName?: string;

  // ── withdrawal changes (see service for the shortening rule) ──────────
  @IsOptional()
  @IsDateString()
  eggWithdrawalEndsOn?: string;

  @IsOptional()
  @IsDateString()
  meatWithdrawalEndsOn?: string;

  @IsOptional()
  @IsBoolean()
  withdrawalUnknown?: boolean;

  @IsOptional()
  @IsBoolean()
  noWithdrawalPeriod?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  withdrawalSource?: string;

  /** Required whenever a withdrawal date is moved EARLIER. */
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  withdrawalChangeNote?: string;
}

export class CompleteTreatmentDto {
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  outcome?: string;
}

export class StopTreatmentDto {
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  reason!: string;
}

export class TreatmentListQueryDto {
  @IsOptional()
  @IsUUID()
  flockId?: string;

  @IsOptional()
  @IsUUID()
  incidentId?: string;

  @IsOptional()
  @IsEnum(TreatmentStatus)
  status?: TreatmentStatus;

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

/** `date` is the farmer's local day — the server never guesses it. */
export class DateQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;
}