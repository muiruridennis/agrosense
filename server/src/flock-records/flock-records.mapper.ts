// flock-records/flock-records.mapper.ts
import { FlockRecord } from './entities/flock-record.entity';
import {
  FlockRecordResponseDto,
  RecordActorDto,
} from './dto/flock-record-response.dto';
import { FarmFlockRecordResponseDto } from './dto/farm-flock-records-response.dto';
import { flockDisplayName } from './utils/flock-label.util';
import { toEggCollectionResponse } from './egg-collection.mapper';
import { toGrowthRecordResponse } from './growth-record.mapper';
import {
  canDelete,
  canEdit,
  canReview,
  canSubmit,
  type RecordActor,
} from './record-permissions';

interface ActorSource {
  id: string;
  fullName?: string | null;
  phoneNumber?: string | null;
}

function toActorDto(u: ActorSource | null | undefined): RecordActorDto | null {
  if (!u) return null;
  return { id: u.id, fullName: u.fullName ?? u.phoneNumber ?? 'Unknown' };
}

/** decimal columns arrive as strings; null stays null, a real 0 stays 0. */
const toNumberOrNull = (v: number | string | null | undefined) =>
  v === null || v === undefined ? null : Number(v);

export function toFlockRecordResponse(
  record: FlockRecord,
  actor: RecordActor,
): FlockRecordResponseDto {
  return {
    id: record.id,
    flockId: record.flockId,
    recordDate: record.recordDate,

    createdAt: record.createdAt,
    updatedAt: record.updatedAt,

    status: record.status,

    createdById: record.createdById,
    createdBy: toActorDto(record.createdBy),

    submittedById: record.submittedById ?? null,
    submittedBy: toActorDto(record.submittedBy),
    submittedAt: record.submittedAt,

    reviewedById: record.reviewedById,
    reviewedBy: toActorDto(record.reviewedBy),
    reviewedAt: record.reviewedAt,
    reviewNote: record.reviewNote,

    mortalityCount: record.mortalityCount,
    cullingCount: record.cullingCount,
    cullingReason: record.cullingReason,

    feedConsumedKg: Number(record.feedConsumedKg),
    feedType: record.feedType,
    waterConsumedLitres: toNumberOrNull(record.waterConsumedLitres),

    sickCount: record.sickCount,
    healthNotes: record.healthNotes,
    houseTemperatureCelsius: toNumberOrNull(record.houseTemperatureCelsius),
    notes: record.notes,

    consumptions: (record.consumptions ?? []).map((line) => ({
      id: line.id,
      itemId: line.itemId,
      itemName: line.item?.name ?? 'Unknown item',
      category: String(line.item?.category ?? ''),
      unit: String(line.item?.unit ?? ''),
      quantity: Number(line.quantity),
      notes: line.notes,
    })),

    eggCollection: record.eggCollection
      ? toEggCollectionResponse(record.eggCollection)
      : null,
    growthRecord: record.growthRecord
      ? toGrowthRecordResponse(record.growthRecord)
      : null,

    // Same functions the service uses to gate writes, so a button shown here
    // can't disagree with what the server will accept.
    capabilities: {
      canEdit: canEdit(record, actor),
      canSubmit: canSubmit(record, actor),
      canReview: canReview(record, actor),
      canDelete: canDelete(record, actor),
    },
  };
}

/**
 * Farm-wide list row: the normal record shape plus flock + house identity.
 * Expects `record.flock` and `record.flock.house` to be loaded (id + name).
 */
export function toFarmFlockRecordResponse(
  record: FlockRecord,
  actor: RecordActor,
): FarmFlockRecordResponseDto {
  const { flock } = record;
  const type = String(flock.type);

  return {
    ...toFlockRecordResponse(record, actor),
    flock: {
      id: flock.id,
      name: flock.name ?? null,
      displayName: flockDisplayName(flock.name, type),
      type,
      status: String(flock.status),
      placementDate: flock.placementDate,
      houseId: flock.house.id,
      house: { id: flock.house.id, name: flock.house.name },
    },
  };
}
