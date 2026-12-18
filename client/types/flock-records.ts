// lib/types/flock-records.ts

export type RecordStatus = "draft" | "submitted" | "approved" | "flagged";

export type FlockType = "layers" | "broilers" | "kienyeji";

export interface FlockRecordActor {
  id: string;
  fullName: string;
}

export interface EggTrayBreakdown {
  fullTrays: number;
  looseEggs: number;
  display: string;
}

export interface EggCollection {
  id: string;
  flockRecordId: string;
  createdAt: string;
  updatedAt: string;
  morningEggs: number;
  afternoonEggs: number;
  eveningEggs: number;
  totalEggs: number;
  trayBreakdown: EggTrayBreakdown;
}

export interface GrowthRecord {
  id: string;
  flockRecordId: string;
  createdAt: string;
  updatedAt: string;
  averageWeightKg: number;
  sampleSize: number | null;
  notes: string | null;
}

export interface RecordFlockHouse {
  id: string;
  name: string;
}

export interface RecordFlock {
  id: string;
  name: string | null;
  displayName: string;
  type: FlockType;
  status: string;
  placementDate: string;
  houseId: string;
  house: RecordFlockHouse;
}

/**
 * What the CALLING user may do with a record right now. Computed by the
 * server from the same functions that gate the writes — the UI shows or hides
 * buttons from this and never re-derives permission rules.
 * It is a snapshot: refetch after any mutation.
 */
export interface RecordCapabilities {
  canEdit: boolean;
  canSubmit: boolean;
  canReview: boolean;
  canDelete: boolean;
}

/** One daily record, as returned by the per-flock routes. */
export interface FlockDailyRecord {
  id: string;
  flockId: string;
  /** YYYY-MM-DD */
  recordDate: string;
  createdAt: string;
  updatedAt: string;

  status: RecordStatus;

  createdById: string;
  createdBy: FlockRecordActor | null;
  submittedById: string | null;
  submittedBy: FlockRecordActor | null;
  submittedAt: string | null;
  reviewedById: string | null;
  reviewedBy: FlockRecordActor | null;
  reviewedAt: string | null;
  reviewNote: string | null;

  mortalityCount: number;
  cullingCount: number;
  cullingReason: string | null;
  feedConsumedKg: number;
  feedType: string | null;
  waterConsumedLitres: number | null;
  sickCount: number;
  healthNotes: string | null;
  houseTemperatureCelsius: number | null;
  notes: string | null;

  eggCollection: EggCollection | null;
  growthRecord: GrowthRecord | null;
  consumptions: FlockRecordConsumption[];
  capabilities: RecordCapabilities;
}

/** One row of the farm-wide list: the record plus flock + house identity. */
export interface FarmFlockRecord extends FlockDailyRecord {
  flock: RecordFlock;
}

export interface RecordsPageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type StatusCounts = Record<RecordStatus, number>;

export interface FarmFlockRecordsPayload {
  data: FarmFlockRecord[];
  meta: RecordsPageMeta;
  statusCounts: StatusCounts;
}

export interface MissingRecordFlock {
  flockId: string;
  name: string | null;
  displayName: string;
  type: FlockType;
  house: RecordFlockHouse;
}

export interface MissingRecordsPayload {
  date: string;
  activeFlocks: number;
  loggedCount: number;
  missing: MissingRecordFlock[];
}

export interface FarmRecordsFilters {
  status?: RecordStatus | "all";
  flockId?: string;
  houseId?: string;
  createdById?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
}

/** GET /farms/:farmId/flocks/:flockId/records/coverage */
export interface RecordCoverage {
  /** Effective window, clipped to the flock's life and to today. */
  from: string;
  to: string;
  expectedDays: number;
  /** Days with a record in ANY status. */
  loggedDays: number;
  /** Logged days whose record is still a draft. */
  draftOnlyDates: string[];
  /** Logged days whose record was flagged and needs correcting. */
  flaggedDates: string[];
  missingDates: string[];
}

/* ─── Write payloads (match CreateFlockRecordDto / UpdateFlockRecordDto) ─── */

export interface EggQuantityPayload {
  eggs?: number;
  trays?: number;
  looseEggs?: number;
}

export interface EggCollectionPayload {
  morning?: EggQuantityPayload;
  afternoon?: EggQuantityPayload;
  evening?: EggQuantityPayload;
}

export interface GrowthRecordPayload {
  averageWeightKg?: number;
  totalSampleWeightKg?: number;
  sampleSize?: number;
  notes?: string;
}

export interface SaveRecordPayload {
  mortalityCount?: number;
  cullingCount?: number;
  cullingReason?: string;
  feedConsumedKg?: number;
  feedType?: string;
  /** `null` clears the value on edit. */
  waterConsumedLitres?: number | null;
  eggCollection?: EggCollectionPayload;
  growthRecord?: GrowthRecordPayload;
  sickCount?: number;
  healthNotes?: string;
  /** `null` clears the value on edit. */
  houseTemperatureCelsius?: number | null;
  notes?: string;
  /** Replaces all inventory consumption lines; send [] to remove all. */
  consumptions?: FlockRecordConsumptionPayload[];
  /** Save and submit for review in the same request. */
  submit?: boolean;
}

export interface CreateRecordPayload extends SaveRecordPayload {
  recordDate: string;
  feedConsumedKg: number;
}

export type UpdateRecordPayload = SaveRecordPayload;

export interface FlockRecordConsumption {
  id: string;
  itemId: string;
  quantity: number;
  notes: string | null;
  item: {
    id: string;
    name: string;
    category: string;
    unit: string;
  };
}

export interface FlockRecordConsumptionPayload {
  itemId: string;
  quantity: number;
  notes?: string;
}
