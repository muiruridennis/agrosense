// flock-records/dtos/flock-record-response.dto.ts
import { RecordStatus } from '../enums/record-status.enum';
import { EggCollectionResponseDto } from './egg-collection-response.dto';
import { GrowthRecordResponseDto } from './growth-record-response.dto';

export class RecordActorDto {
  id!: string;
  fullName!: string;
}

/**
 * What the CALLING user may do with this record right now, computed on the
 * server from record-permissions.ts — the same functions that gate the
 * writes. The UI shows/hides buttons from this; it never re-derives rules.
 * Reflects the record's state at response time: refetch after a mutation.
 */
export class RecordCapabilitiesDto {
  canEdit!: boolean;
  canSubmit!: boolean;
  canReview!: boolean;
  canDelete!: boolean;
}

/** One stock item used on this record (feed or supplement). */
export class FlockRecordConsumptionResponseDto {
  id!: string;
  itemId!: string;
  itemName!: string;
  /** StockCategory value: 'feed' | 'supplement' */
  category!: string;
  /** Tracking unit of the item, e.g. 'kg'. */
  unit!: string;
  quantity!: number;
  notes!: string | null;
}

export class FlockRecordResponseDto {
  id!: string;
  flockId!: string;
  recordDate!: Date;

  createdAt!: Date;
  updatedAt!: Date;

  // ─── Workflow ─────────────────────────────────────────────
  status!: RecordStatus;

  createdById!: string;
  createdBy!: RecordActorDto | null;

  submittedById!: string | null;
  submittedBy!: RecordActorDto | null;
  submittedAt!: Date | null;

  reviewedById!: string | null;
  reviewedBy!: RecordActorDto | null;
  reviewedAt!: Date | null;
  reviewNote!: string | null;

  // ─── Data ─────────────────────────────────────────────────
  mortalityCount!: number;
  cullingCount!: number;
  cullingReason!: string | null;

  feedConsumedKg!: number;
  feedType!: string | null;
  waterConsumedLitres!: number | null;

  sickCount!: number;
  healthNotes!: string | null;
  houseTemperatureCelsius!: number | null;
  notes!: string | null;

  eggCollection!: EggCollectionResponseDto | null;
  growthRecord!: GrowthRecordResponseDto | null;

  /**
   * Inventory items used. Posted to stock and Finance when the record is
   * approved. When any FEED line exists, `feedConsumedKg` is their total.
   */
  consumptions!: FlockRecordConsumptionResponseDto[];

  // ─── Per-caller ───────────────────────────────────────────
  capabilities!: RecordCapabilitiesDto;
}
