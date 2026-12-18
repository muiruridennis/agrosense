// flock-records/dtos/record-coverage-query.dto.ts
import { Matches } from 'class-validator';

/** Widest window one coverage request may span (inclusive days). */
export const RECORD_COVERAGE_MAX_DAYS = 366;

export class RecordCoverageQueryDto {
  /** Inclusive, strictly YYYY-MM-DD. Real-date check lives in the service. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'from must be in YYYY-MM-DD format',
  })
  from!: string;

  /** Inclusive, strictly YYYY-MM-DD. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'to must be in YYYY-MM-DD format',
  })
  to!: string;
}