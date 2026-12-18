// flock-records/dtos/growth-record-response.dto.ts

export class GrowthRecordResponseDto {
  id!: string;

  flockRecordId!: string;

  createdAt!: Date;

  updatedAt!: Date;

  /** Resolved average live weight in kg — the single number the entity stores. */
  averageWeightKg!: number;

  /**
   * How many birds were weighed. Nullable because the caller may have
   * submitted `averageWeightKg` directly without a sample — the entity
   * accepts that case explicitly (see GrowthRecordDto).
   */
  sampleSize!: number | null;

  notes!: string | null;
}