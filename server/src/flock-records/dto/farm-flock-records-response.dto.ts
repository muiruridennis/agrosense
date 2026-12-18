// flock-records/dtos/farm-flock-records-response.dto.ts
import { RecordStatus } from '../enums/record-status.enum';
import { FlockRecordResponseDto } from './flock-record-response.dto';

export class FarmRecordHouseDto {
  id!: string;
  name!: string;
}

/** Just enough flock context for a farm-wide row to be recognisable. */
export class FarmRecordFlockDto {
  id!: string;

  /** Raw name as the farmer entered it — null if the batch was never named. */
  name!: string | null;

  /** Always present: `name`, or a type-based fallback like "Layers flock". */
  displayName!: string;

  type!: string;
  status!: string;
  placementDate!: Date;

  /** Kept alongside `house.id` so existing readers of `flock.houseId` keep working. */
  houseId!: string;
  house!: FarmRecordHouseDto;
}

export class FarmFlockRecordResponseDto extends FlockRecordResponseDto {
  flock!: FarmRecordFlockDto;
}

export class PageMetaDto {
  page!: number;
  limit!: number;
  total!: number;
  totalPages!: number;
}

export class FarmFlockRecordListResponseDto {
  data!: FarmFlockRecordResponseDto[];
  meta!: PageMetaDto;

  /**
   * Counts per status under the SAME filters except `status` — so a UI can
   * show "Submitted (7)" on a tab while the list is filtered to another tab.
   */
  statusCounts!: Record<RecordStatus, number>;
}


// ─── Missing-records ("who hasn't logged today") ─────────────────────────

export class MissingRecordFlockDto {
  flockId!: string;
  name!: string | null;
  displayName!: string;
  type!: string;
  house!: FarmRecordHouseDto;
}

export class MissingRecordsResponseDto {
  /** The date that was checked, echoed back (YYYY-MM-DD). */
  date!: string;

  /** Active flocks on the farm that were expected to log on `date`. */
  activeFlocks!: number;

  /** Of those, how many have a record for `date` in ANY status. */
  loggedCount!: number;

  /** Active flocks with no record at all for `date`, ordered by house name. */
  missing!: MissingRecordFlockDto[];
}