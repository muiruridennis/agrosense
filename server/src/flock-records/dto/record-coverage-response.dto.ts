// flock-records/dtos/record-coverage-response.dto.ts

/**
 * Which days in a window have / lack a record for ONE flock.
 *
 * "Logged" means a record in ANY status — the same rule as
 * getMissingRecords, so this page and the farm-wide "who hasn't logged
 * today" agree. Draft and flagged days are broken out so they don't hide.
 */
export class RecordCoverageResponseDto {
  /** Effective window (YYYY-MM-DD), clipped to the flock's life and to today. */
  from!: string;
  to!: string;

  /** Days in the effective window. */
  expectedDays!: number;

  /** Days with a record in any status. */
  loggedDays!: number;

  /** Logged days whose record is still a DRAFT (saved, never submitted). */
  draftOnlyDates!: string[];

  /** Logged days whose record was FLAGGED and needs correcting. */
  flaggedDates!: string[];

  /** Days with no record at all. Ascending. */
  missingDates!: string[];
}