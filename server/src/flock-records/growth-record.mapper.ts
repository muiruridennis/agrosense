// flock-records/growth-record.mapper.ts

import { GrowthRecord } from './entities/growth-record.entity';
import { GrowthRecordResponseDto } from './dto/growth-record-response.dto';

/**
 * The entity stores a resolved `averageWeightKg` (already divided by
 * sampleSize if the caller submitted totalSampleWeightKg). The response
 * exposes the resolved value plus the raw inputs the farmer actually
 * entered when available — so the UI can say "1.92 kg (30 birds sampled)"
 * or just "1.92 kg" depending on what's known.
 */
export function toGrowthRecordResponse(
  growth: GrowthRecord,
): GrowthRecordResponseDto {
  return {
    id: growth.id,
    flockRecordId: growth.flockRecordId,
    createdAt: growth.createdAt,
    updatedAt: growth.updatedAt,

    averageWeightKg: Number(growth.averageWeightKg),
    sampleSize: growth.sampleSize,
    notes: growth.notes,
  };
}
