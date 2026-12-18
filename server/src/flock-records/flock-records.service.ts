import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  DataSource,
  EntityManager,
  In,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { FlockRecord } from './entities/flock-record.entity';
import { EggCollection } from './entities/egg-collection.entity';
import { GrowthRecord } from './entities/growth-record.entity';
import { FlockRecordConsumption } from './entities/flock-record-consumption.entity';
import { StockItem } from '../inventory/entities/stock-item.entity';
import {
  StockCategory,
  StockConsumptionSource,
  StockUnit,
} from '../inventory/enums/stock.enums';
import { InventoryService } from '../inventory/inventory.service';

import { CreateFlockRecordDto } from './dto/create-flock-record.dto';
import { UpdateFlockRecordDto } from './dto/update-flock-record.dto';
import { ReviewRecordDto, ReviewDecision } from './dto/review-record.dto';
import {
  FARM_RECORDS_DEFAULT_LIMIT,
  FARM_RECORDS_MAX_LIMIT,
  FarmFlockRecordsQueryDto,
  FlockRecordsFilterDto,
} from './dto/flock-records-query.dto';
import { resolveEggCount } from './utils/eggQuantity.util';
import { resolveAverageWeightKg } from './utils/growth-weight.util';

import { RecordStatus } from './enums/record-status.enum';
import {
  FLOCK_RECORD_CHANGED,
  FlockRecordChangedEvent,
  FlockRecordChangeReason,
} from './flock-record.events';
import {
  RecordActor,
  canEdit,
  canSubmit,
  canReview,
  canDelete,
} from './record-permissions';

import { MissingRecordsResponseDto } from './dto/farm-flock-records-response.dto';
import { RECORD_COVERAGE_MAX_DAYS } from './dto/record-coverage-query.dto';
import { RecordCoverageResponseDto } from './dto/record-coverage-response.dto';
import { flockDisplayName } from './utils/flock-label.util';
import {
  isStrictIsoDate,
  todayInFarmTimezone,
  toDayString,
} from '../common/utils/farm-date.util';

import { FlockService } from '../flock/flock.service';
import { Flock } from '../flock/entities/flock.entity';
import {
  FlockCapability,
  FlockStatus,
  FLOCK_CAPABILITIES,
} from '../flock/enums';

@Injectable()
export class FlockRecordsService {
  constructor(
    @InjectRepository(FlockRecord)
    private readonly recordRepo: Repository<FlockRecord>,

    private readonly flockService: FlockService,

    private readonly dataSource: DataSource,

    private readonly inventoryService: InventoryService,

    private readonly eventEmitter: EventEmitter2,
  ) {}

  private readonly logger = new Logger(FlockRecordsService.name);

  // ═══════════════════════════════════════════════════════════════════════
  // CREATE
  // Lands as DRAFT by default. With `submit: true` it is written as
  // SUBMITTED in the SAME save (one-step path for workers), so there is never
  // an orphan draft if the submit half would have failed. No population
  // effect here either way — that only happens when the record is approved
  // (see reviewRecord). An unreviewed record must be invisible to the
  // flock's live numbers.
  // ═══════════════════════════════════════════════════════════════════════

  async createRecord(
    flockId: string,
    farmId: string,
    actor: RecordActor,
    dto: CreateFlockRecordDto,
  ): Promise<FlockRecord> {
    const flock = await this.flockService.getFlock(flockId, farmId);

    this.assertFlockCanReceiveRecords(flock);
    this.assertRecordDateAllowed(dto.recordDate);
    this.validateProductionData(flock, dto);

    const mortalityCount = dto.mortalityCount ?? 0;
    const cullingCount = dto.cullingCount ?? 0;
    const sickCount = dto.sickCount ?? 0;

    this.validatePopulationChange(
      flock,
      mortalityCount,
      cullingCount,
      sickCount,
    );
    this.validateCulling(cullingCount, dto.cullingReason);

    const morningEggs = resolveEggCount(dto.eggCollection?.morning);
    const afternoonEggs = resolveEggCount(dto.eggCollection?.afternoon);
    const eveningEggs = resolveEggCount(dto.eggCollection?.evening);

    let resolvedWeightKg: number | null = null;
    if (dto.growthRecord) {
      resolvedWeightKg = resolveAverageWeightKg(dto.growthRecord);
      if (resolvedWeightKg === null) {
        throw new BadRequestException(
          'averageWeightKg or totalSampleWeightKg + sampleSize is required to record growth data',
        );
      }
    }

    const recordDate = this.toRecordDate(dto.recordDate);

    // No transaction needed here anymore — creation no longer touches
    // Flock at all, so there's nothing cross-entity to make atomic.
    const existing = await this.recordRepo.findOne({
      where: { flockId, recordDate },
    });

    if (existing) {
      throw new ConflictException(
        `A flock record already exists for ${dto.recordDate}`,
      );
    }

    const eggCollection = dto.eggCollection
      ? Object.assign(new EggCollection(), {
          morningEggs,
          afternoonEggs,
          eveningEggs,
        })
      : null;

    const growthRecord = dto.growthRecord
      ? Object.assign(new GrowthRecord(), {
          averageWeightKg: resolvedWeightKg,
          sampleSize: dto.growthRecord.sampleSize ?? null,
          notes: dto.growthRecord.notes?.trim() || null,
        })
      : null;

    const record = this.recordRepo.create({
      flockId,
      recordDate,

      status: RecordStatus.DRAFT,
      createdById: actor.id,

      mortalityCount,
      cullingCount,
      cullingReason: dto.cullingReason?.trim() || null,

      feedConsumedKg: dto.feedConsumedKg ?? 0,
      feedType: dto.feedType?.trim() || null,

      waterConsumedLitres: dto.waterConsumedLitres ?? null,

      sickCount,
      healthNotes: dto.healthNotes?.trim() || null,

      houseTemperatureCelsius: dto.houseTemperatureCelsius ?? null,

      notes: dto.notes?.trim() || null,

      eggCollection,
      growthRecord,
    });

    // One-step path: check permission BEFORE anything is persisted, so a
    // forbidden submit leaves no orphan draft behind. Checked while the
    // entity is still a DRAFT, which is the state canSubmit expects.
    if (dto.submit) {
      if (!canSubmit(record, actor)) {
        throw new ForbiddenException('You cannot submit this record');
      }
      // assertRecordDateAllowed above already rules out a future date, so
      // the future-date gate used by submitRecord isn't needed here.
      record.status = RecordStatus.SUBMITTED;
      record.submittedById = actor.id;
      record.submittedAt = new Date();
    }

    let saved: FlockRecord;
    try {
      saved = await this.dataSource.transaction(async (manager) => {
        const savedRecord = await manager
          .getRepository(FlockRecord)
          .save(record);
        const rows = await this.buildConsumptionRows(
          manager,
          farmId,
          savedRecord.id,
          dto.consumptions ?? [],
        );
        const hasFeedLines = rows.some(
          (row) => row.item.category === StockCategory.FEED,
        );
        if (!hasFeedLines && dto.feedConsumedKg === undefined) {
          throw new BadRequestException(
            'Enter the feed used, or pick a feed item from inventory',
          );
        }
        if (rows.length) {
          await manager.getRepository(FlockRecordConsumption).save(rows);
        }
        // Feed lines (inventory) are authoritative for the aggregate that
        // existing analytics read. With no FEED line — no lines at all, or
        // supplements only — the figure the farmer typed stands. (It used to
        // be overwritten with 0 whenever `consumptions` was present.)
        if (hasFeedLines) {
          savedRecord.feedConsumedKg = this.sumFeedConsumptionKg(rows);
          await manager.getRepository(FlockRecord).save(savedRecord);
        }
        return savedRecord;
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException(
          `A flock record already exists for ${dto.recordDate}`,
        );
      }
      throw error;
    }

    if (dto.submit) {
      this.emitChanged(farmId, flockId, saved.id, 'submitted');
      // Re-read so the response carries fresh actor relations, as
      // submitRecord does.
      return this.getRecord(saved.id, flockId, farmId);
    }

    return this.getRecord(saved.id, flockId, farmId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SUBMIT — draft → submitted. No population effect yet.
  // ═══════════════════════════════════════════════════════════════════════

  async submitRecord(
    recordId: string,
    flockId: string,
    farmId: string,
    actor: RecordActor,
  ): Promise<FlockRecord> {
    const record = await this.getRecord(recordId, flockId, farmId);

    if (record.status !== RecordStatus.DRAFT) {
      throw new ConflictException(
        `Only a draft record can be submitted — this record is ${record.status}`,
      );
    }

    if (!canSubmit(record, actor)) {
      throw new ForbiddenException('You cannot submit this record');
    }

    this.assertExistingRecordNotInFuture(record.recordDate, 'submitted');

    // Conditional update: the WHERE status = DRAFT is the atomic guard, so a
    // double-tap or a concurrent owner edit can't submit twice.
    const result = await this.recordRepo.update(
      { id: recordId, status: RecordStatus.DRAFT },
      {
        status: RecordStatus.SUBMITTED,
        submittedById: actor.id,
        submittedAt: new Date(),
      },
    );
    this.assertTransitionApplied(result.affected);

    this.emitChanged(farmId, flockId, recordId, 'submitted');

    // Re-read so the response carries fresh actor relations.
    return this.getRecord(recordId, flockId, farmId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // REVIEW — submitted → approved (applies population here) or flagged.
  //
  // OPEN QUESTION I've made a call on: review is allowed even if the flock
  // has since closed, so a queue of pending records isn't stuck forever.
  // Only *new* records and edits are blocked on a closed flock. Confirm
  // this is what you want.
  // ═══════════════════════════════════════════════════════════════════════

  async reviewRecord(
    recordId: string,
    flockId: string,
    farmId: string,
    actor: RecordActor,
    dto: ReviewRecordDto,
  ): Promise<FlockRecord> {
    const record = await this.getRecord(recordId, flockId, farmId);

    if (record.status !== RecordStatus.SUBMITTED) {
      throw new ConflictException(
        `Only a submitted record can be reviewed — this record is ${record.status}`,
      );
    }

    if (!canReview(record, actor)) {
      throw new ForbiddenException('You cannot review this record');
    }

    if (dto.decision === ReviewDecision.FLAG && !dto.note?.trim()) {
      throw new BadRequestException(
        'A note is required when flagging a record',
      );
    }

    if (dto.decision === ReviewDecision.FLAG) {
      const flagged = await this.recordRepo.update(
        { id: recordId, status: RecordStatus.SUBMITTED },
        {
          status: RecordStatus.FLAGGED,
          reviewedById: actor.id,
          reviewedAt: new Date(),
          reviewNote: dto.note!.trim(),
        },
      );
      this.assertTransitionApplied(flagged.affected);

      this.emitChanged(farmId, flockId, recordId, 'flagged');

      return this.getRecord(recordId, flockId, farmId);
    }

    // A record dated in the future can be FLAGGED (sent back to be fixed)
    // but never approved: approval is what changes the flock's numbers.
    this.assertExistingRecordNotInFuture(record.recordDate, 'approved');

    // ── APPROVE — the one place population changes take effect ─────────
    const populationReduction = record.mortalityCount + record.cullingCount;

    let approvalManager: EntityManager | undefined;
    await this.dataSource.transaction(async (manager) => {
      approvalManager = manager;
      // Lock the flock row so two concurrent approvals serialize here and
      // each sees the other's effect. Plain getFlock() reads outside this
      // transaction with no lock, so it can't give that guarantee. A
      // query builder (not findOne) is used on purpose: Postgres rejects
      // FOR UPDATE on the nullable side of an outer join, which is what
      // eager relations would produce.
      if (populationReduction > 0) {
        const flock = await manager
          .getRepository(Flock)
          .createQueryBuilder('f')
          .setLock('pessimistic_write')
          .where('f.id = :flockId', { flockId })
          .getOne();

        if (!flock) {
          throw new NotFoundException(`Flock ${flockId} not found`);
        }

        if (populationReduction > flock.currentCount) {
          throw new BadRequestException(
            `Approving this record would reduce the flock below zero ` +
              `(current: ${flock.currentCount}, reduction: ${populationReduction})`,
          );
        }
      }

      // Atomic status guard — if another request already approved/flagged/
      // edited this record, affected is 0 and population is NOT adjusted.
      const approved = await manager.getRepository(FlockRecord).update(
        { id: recordId, status: RecordStatus.SUBMITTED },
        {
          status: RecordStatus.APPROVED,
          reviewedById: actor.id,
          reviewedAt: new Date(),
          reviewNote: dto.note?.trim() || null,
        },
      );
      this.assertTransitionApplied(approved.affected);

      // Inventory is posted only as part of approval, dated to the RECORD's
      // day (so Finance books the cost on the day the feed was used, not the
      // day a manager got round to reviewing it). Records without consumption
      // lines — every record that predates inventory tracking — post nothing.
      const approvedRecord = await manager.getRepository(FlockRecord).findOne({
        where: { id: recordId },
        relations: { consumptions: true },
      });
      if (!approvedRecord) {
        throw new NotFoundException(`Flock record ${recordId} not found`);
      }
      if (approvedRecord.consumptions?.length) {
        await this.syncApprovedRecordInventory(
          manager,
          approvedRecord,
          farmId,
          actor.id,
        );
      }

      if (populationReduction > 0) {
        await this.flockService.adjustPopulation(
          flockId,
          -populationReduction,
          manager,
        );
      }
    });

    if (approvalManager) {
      await this.inventoryService.flushEvents(approvalManager);
    }

    this.emitChanged(farmId, flockId, recordId, 'approved');

    return this.getRecord(recordId, flockId, farmId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ MANY
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * With no filters this behaves exactly as before (all records, newest
   * first). Filters/limit are opt-in so existing clients are unaffected.
   */
  async getRecords(
    flockId: string,
    farmId: string,
    filters: FlockRecordsFilterDto = {},
  ): Promise<FlockRecord[]> {
    await this.flockService.getFlock(flockId, farmId);
    this.assertValidDateRange(filters.from, filters.to);

    const qb = this.recordRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.eggCollection', 'egg')
      .leftJoinAndSelect('r.growthRecord', 'growth')
      .leftJoinAndSelect('r.consumptions', 'consumption')
      .leftJoinAndSelect('consumption.item', 'consumptionItem')
      .leftJoinAndSelect('r.createdBy', 'createdBy')
      .leftJoinAndSelect('r.submittedBy', 'submittedBy')
      .leftJoinAndSelect('r.reviewedBy', 'reviewedBy')
      .where('r.flockId = :flockId', { flockId });

    if (filters.status) {
      qb.andWhere('r.status = :status', { status: filters.status });
    }
    if (filters.from) {
      qb.andWhere('r.recordDate >= :from', { from: filters.from });
    }
    if (filters.to) {
      qb.andWhere('r.recordDate <= :to', { to: filters.to });
    }

    qb.orderBy('r.recordDate', 'DESC');

    if (filters.limit) {
      qb.take(Number(filters.limit));
    }

    return qb.getMany();
  }

  /** Records a manager/owner needs to act on. Drives the review queue UI. */
  async getPendingReview(
    flockId: string,
    farmId: string,
  ): Promise<FlockRecord[]> {
    await this.flockService.getFlock(flockId, farmId);

    return this.recordRepo.find({
      where: { flockId, status: RecordStatus.SUBMITTED },
      relations: {
        createdBy: true,
        submittedBy: true,
        consumptions: { item: true },
      },
      order: { submittedAt: 'ASC' },
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ MANY — FARM-WIDE
  //
  // Scope is enforced by joining record → flock → house and pinning
  // house.farmId to the route's farmId (which FarmAccessGuard has already
  // authorised). There is deliberately no way to omit that predicate.
  // Visibility matches the per-flock list: any farm member can read.
  // ═══════════════════════════════════════════════════════════════════════

  async getFarmRecords(
    farmId: string,
    query: FarmFlockRecordsQueryDto,
  ): Promise<{
    records: FlockRecord[];
    meta: { page: number; limit: number; total: number; totalPages: number };
    statusCounts: Record<RecordStatus, number>;
  }> {
    this.assertValidDateRange(query.from, query.to);

    // Coerce defensively: if the global ValidationPipe isn't running with
    // transform:true, query values reach us as strings.
    const page = Math.max(1, Math.floor(Number(query.page)) || 1);
    const limit = Math.min(
      FARM_RECORDS_MAX_LIMIT,
      Math.max(
        1,
        Math.floor(Number(query.limit)) || FARM_RECORDS_DEFAULT_LIMIT,
      ),
    );
    const direction = query.order === 'asc' ? 'ASC' : 'DESC';

    const listQb = this.recordRepo
      .createQueryBuilder('r')
      .innerJoin('r.flock', 'f')
      .innerJoin('f.house', 'h')
      // Partial select of flock/house: the list needs identity, the names
      // a row label is built from, type and status — not the full rows.
      .addSelect([
        'f.id',
        'f.name',
        'f.type',
        'f.status',
        'f.placementDate',
        'h.id',
        'h.name',
      ])
      .leftJoinAndSelect('r.eggCollection', 'egg')
      .leftJoinAndSelect('r.growthRecord', 'growth')
      .leftJoinAndSelect('r.consumptions', 'consumption')
      .leftJoinAndSelect('consumption.item', 'consumptionItem')
      .leftJoinAndSelect('r.createdBy', 'createdBy')
      .leftJoinAndSelect('r.submittedBy', 'submittedBy')
      .leftJoinAndSelect('r.reviewedBy', 'reviewedBy');

    this.applyFarmFilters(listQb, farmId, query);
    if (query.status) {
      listQb.andWhere('r.status = :status', { status: query.status });
    }
    listQb
      .orderBy('r.recordDate', direction)
      .addOrderBy('r.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    // Status counts ignore the status filter itself (see response DTO).
    const countsQb = this.recordRepo
      .createQueryBuilder('r')
      .innerJoin('r.flock', 'f')
      .innerJoin('f.house', 'h')
      .select('r.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('r.status');
    this.applyFarmFilters(countsQb, farmId, query);

    const [[records, total], countRows] = await Promise.all([
      listQb.getManyAndCount(),
      countsQb.getRawMany<{ status: RecordStatus; count: string }>(),
    ]);

    const statusCounts = Object.values(RecordStatus).reduce(
      (acc, status) => ({ ...acc, [status]: 0 }),
      {} as Record<RecordStatus, number>,
    );
    for (const row of countRows) {
      statusCounts[row.status] = parseInt(row.count, 10);
    }

    return {
      records,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      statusCounts,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // MISSING RECORDS — "which active flocks haven't logged on <date>?"
  //
  // A list of records can't answer this (a flock with no record produces no
  // row), so it's computed here: active flocks on the farm minus the flocks
  // that have a record for the date. ANY status counts as logged — a draft
  // means someone has started the day, and stuck drafts are already visible
  // via the status filter / statusCounts on the main list.
  // Flocks come through FlockService, never a raw Repository<Flock>.
  // ═══════════════════════════════════════════════════════════════════════

  async getMissingRecords(
    farmId: string,
    date: string,
  ): Promise<MissingRecordsResponseDto> {
    const activeFlocks = await this.flockService.getFlocks(
      farmId,
      FlockStatus.ACTIVE,
    );

    if (!activeFlocks.length) {
      return { date, activeFlocks: 0, loggedCount: 0, missing: [] };
    }

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .select('r.flockId', 'flockId')
      .where('r.flockId IN (:...flockIds)', {
        flockIds: activeFlocks.map((flock) => flock.id),
      })
      .andWhere('r.recordDate = :date', { date })
      .getRawMany<{ flockId: string }>();

    const logged = new Set(rows.map((row) => row.flockId));

    const missing = activeFlocks
      .filter((flock) => !logged.has(flock.id))
      .map((flock) => ({
        flockId: flock.id,
        name: flock.name ?? null,
        displayName: flockDisplayName(flock.name, String(flock.type)),
        type: String(flock.type),
        house: { id: flock.house.id, name: flock.house.name },
      }))
      .sort(
        (a, b) =>
          a.house.name.localeCompare(b.house.name) ||
          a.displayName.localeCompare(b.displayName),
      );

    return {
      date,
      activeFlocks: activeFlocks.length,
      loggedCount: activeFlocks.length - missing.length,
      missing,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // COVERAGE — which days in a range have / lack a record for ONE flock
  // Same "logged" rule as getMissingRecords: a record in ANY status counts,
  // so the flock page and the farm-wide "who hasn't logged today" agree.
  // Drafts and flagged days are broken out so a stuck draft or a record sent
  // back for correction isn't invisible. Read-only; no schema impact.
  //
  // The window is clipped to the flock's life — nothing before placement,
  // nothing after the day it was closed, nothing in the future on the
  // farm's calendar — so a young or closed flock isn't reported as
  // "missing" for days it was never expected to log.
  // ═══════════════════════════════════════════════════════════════════════

  async getRecordCoverage(
    flockId: string,
    farmId: string,
    from: string,
    to: string,
  ): Promise<RecordCoverageResponseDto> {
    const flock = await this.flockService.getFlock(flockId, farmId);

    if (!isStrictIsoDate(from) || !isStrictIsoDate(to)) {
      throw new BadRequestException(
        'from and to must be real calendar dates in YYYY-MM-DD format',
      );
    }
    this.assertValidDateRange(from, to);

    const requestedDays =
      (this.toRecordDate(to).getTime() - this.toRecordDate(from).getTime()) /
        86_400_000 +
      1;
    if (requestedDays > RECORD_COVERAGE_MAX_DAYS) {
      throw new BadRequestException(
        `The window cannot span more than ${RECORD_COVERAGE_MAX_DAYS} days`,
      );
    }

    const placementDay = toDayString(flock.placementDate);
    const today = todayInFarmTimezone();
    const closedDay = flock.closedAt ? toDayString(flock.closedAt) : null;

    const start = from > placementDay ? from : placementDay;
    let end = to < today ? to : today;
    if (closedDay && closedDay < end) end = closedDay;

    if (start > end) {
      return {
        from,
        to,
        expectedDays: 0,
        loggedDays: 0,
        draftOnlyDates: [],
        flaggedDates: [],
        missingDates: [],
      };
    }

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .select('r.recordDate', 'recordDate')
      .addSelect('r.status', 'status')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.recordDate >= :start', { start })
      .andWhere('r.recordDate <= :end', { end })
      .getRawMany<{ recordDate: string | Date; status: RecordStatus }>();

    // One record per flock per day (unique constraint), so a plain map is exact.
    const statusByDay = new Map(
      rows.map((row) => [toDayString(row.recordDate), row.status]),
    );

    const draftOnlyDates: string[] = [];
    const flaggedDates: string[] = [];
    const missingDates: string[] = [];
    const days = this.enumerateDays(start, end);

    for (const day of days) {
      const status = statusByDay.get(day);
      if (status === undefined) {
        missingDates.push(day);
      } else if (status === RecordStatus.DRAFT) {
        draftOnlyDates.push(day);
      } else if (status === RecordStatus.FLAGGED) {
        flaggedDates.push(day);
      }
    }

    return {
      from: start,
      to: end,
      expectedDays: days.length,
      loggedDays: days.length - missingDates.length,
      draftOnlyDates,
      flaggedDates,
      missingDates,
    };
  }

  async getPortfolioMissingRecords(
    farmIds: string[],
    date: string,
  ): Promise<
    Array<{
      farmId: string;
      flockId: string;
      name: string | null;
      neverLogged: boolean;
    }>
  > {
    if (!farmIds.length) return [];

    // Suspended flocks are open and counted on the dashboard, so they are expected
    // to log too; otherwise a silent suspended flock reads as "up to date".
    const activeFlocks = await this.flockService.getFlocksForFarms(farmIds, [
      FlockStatus.ACTIVE,
      FlockStatus.SUSPENDED,
    ]);

    const expected = activeFlocks.filter(
      (flock) => toDayString(flock.placementDate) <= date,
    );
    if (!expected.length) return [];

    const flockIds = expected.map((flock) => flock.id);
    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .select('r.flockId', 'flockId')
      .addSelect('MIN(r.recordDate)', 'firstDate')
      .addSelect(
        // Only SUBMITTED/APPROVED count as logged: the same rule the insight
        // engine and lastSubmittedDate use. A draft is not a record yet.
        `MAX(CASE WHEN r.recordDate = :date AND r.status IN (:...usable) THEN 1 ELSE 0 END)`,
        'loggedOnDate',
      )
      .where('r.flockId IN (:...flockIds)', { flockIds })
      .andWhere('r.recordDate <= :date', { date })
      .groupBy('r.flockId')
      .setParameter('date', date)
      .setParameter('usable', [RecordStatus.SUBMITTED, RecordStatus.APPROVED])
      .getRawMany<{
        flockId: string;
        firstDate: string;
        loggedOnDate: string;
      }>();

    const history = new Map(rows.map((row) => [row.flockId, row]));

    return expected
      .filter((flock) => Number(history.get(flock.id)?.loggedOnDate ?? 0) === 0)
      .map((flock) => ({
        farmId: flock.house?.farmId,
        flockId: flock.id,
        name: flock.name ?? null,
        neverLogged: !history.get(flock.id)?.firstDate,
      }))
      .filter(
        (
          row,
        ): row is {
          farmId: string;
          flockId: string;
          name: string | null;
          neverLogged: boolean;
        } => !!row.farmId,
      );
  }

  /**
   * Daily production aggregates for a set of flocks, APPROVED records only.
   *
   * One row per (date, farmId, flockId). Days with no approved record
   * produce no row — the caller fills the gaps. This is the source of
   * truth for portfolio production charts: it must never disagree with
   * what the farm pages show, so the APPROVED-only rule is non-negotiable.
   *
   * Broiler flocks legitimately have no egg collection. They are LEFT
   * JOINed, not INNER JOINed, so their mortality/culling still counts.
   *
   * `eggs` is null when the record has no egg collection. A layer record saved
   * without an egg section is "eggs not logged", not "zero eggs".
   *
   * @param farmIds   Farms in scope (defence-in-depth guard: a flockId
   *                  outside this set cannot leak through the join).
   * @param flockIds  Flocks to aggregate (from FlockService, open flocks).
   * @param from      YYYY-MM-DD inclusive.
   * @param to        YYYY-MM-DD inclusive.
   */
  async getDailyProductionAggregates(
    farmIds: string[],
    flockIds: string[],
    from: string,
    to: string,
  ): Promise<
    Array<{
      date: string;
      farmId: string;
      flockId: string;
      /** Null = the record has no egg collection (not logged), never 0. */
      eggs: number | null;
      mortality: number;
      culling: number;
      feedKg: number;
      waterLitres: number;
      sickCount: number;
    }>
  > {
    if (!farmIds.length || !flockIds.length) return [];
    this.assertValidDateRange(from, to);

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoin('r.flock', 'f')
      .innerJoin('f.house', 'h')
      .leftJoin('r.eggCollection', 'egg')
      .select("to_char(r.recordDate, 'YYYY-MM-DD')", 'date')
      .addSelect('h.farmId', 'farmId')
      .addSelect('r.flockId', 'flockId')
      .addSelect(
        // No egg_collections row means eggs were not logged: NULL, not 0. The
        // session columns are NOT NULL DEFAULT 0, so a row's sum is always real.
        'CASE WHEN COUNT(egg.id) = 0 THEN NULL ELSE SUM(egg.morningEggs + egg.afternoonEggs + egg.eveningEggs) END',
        'eggs',
      )
      .addSelect('COALESCE(SUM(r.mortalityCount), 0)', 'mortality')
      .addSelect('COALESCE(SUM(r.cullingCount), 0)', 'culling')
      .addSelect('COALESCE(SUM(r.feedConsumedKg), 0)', 'feedKg')
      .addSelect('COALESCE(SUM(r.waterConsumedLitres), 0)', 'waterLitres')
      .addSelect('COALESCE(SUM(r.sickCount), 0)', 'sickCount')
      .where('r.status = :status', { status: RecordStatus.APPROVED })
      .andWhere('r.recordDate BETWEEN :from AND :to', { from, to })
      .andWhere('r.flockId IN (:...flockIds)', { flockIds })
      .andWhere('h.farmId IN (:...farmIds)', { farmIds })
      .groupBy('r.recordDate')
      .addGroupBy('h.farmId')
      .addGroupBy('r.flockId')
      .orderBy('r.recordDate', 'ASC')
      .getRawMany<{
        date: string;
        farmId: string;
        flockId: string;
        eggs: string | null;
        mortality: string;
        culling: string;
        feedKg: string;
        waterLitres: string;
        sickCount: string;
      }>();

    return rows.map((row) => ({
      date: row.date,
      farmId: row.farmId,
      flockId: row.flockId,
      eggs: row.eggs === null ? null : parseInt(row.eggs, 10),
      mortality: parseInt(row.mortality, 10),
      culling: parseInt(row.culling, 10),
      feedKg: parseFloat(row.feedKg),
      waterLitres: parseFloat(row.waterLitres),
      sickCount: parseInt(row.sickCount, 10),
    }));
  }

  /** Sum FEED-category lines only; supplements must not inflate feed analytics. */
  private sumFeedConsumptionKg(rows: FlockRecordConsumption[]): number {
    const total = rows.reduce((sum, row) => {
      return row.item.category === StockCategory.FEED
        ? sum + Number(row.quantity)
        : sum;
    }, 0);
    return Number(total.toFixed(3));
  }

  /** Validate and map consumption lines to farm-owned active stock items. */
  private async buildConsumptionRows(
    manager: import('typeorm').EntityManager,
    farmId: string,
    flockRecordId: string,
    lines: Array<{ itemId: string; quantity: number; notes?: string }>,
    /** Items this record already had — allowed to stay even if since deactivated. */
    existingItemIds: ReadonlySet<string> = new Set(),
  ): Promise<FlockRecordConsumption[]> {
    if (!lines.length) return [];

    const itemIds = lines.map((line) => line.itemId);
    if (new Set(itemIds).size !== itemIds.length) {
      throw new BadRequestException(
        'Each inventory item can appear only once in a daily record. Combine its quantity into one line.',
      );
    }

    const items = await manager
      .getRepository(StockItem)
      .find({ where: { id: In(itemIds), farmId } });
    const itemsById = new Map(items.map((item) => [item.id, item]));

    return lines.map((line) => {
      const item = itemsById.get(line.itemId);
      if (!item)
        throw new BadRequestException(
          'One or more selected inventory items do not belong to this farm.',
        );
      if (!item.isActive && !existingItemIds.has(item.id)) {
        throw new BadRequestException(
          `Inventory item "${item.name}" is inactive.`,
        );
      }
      if (
        item.category !== StockCategory.FEED &&
        item.category !== StockCategory.SUPPLEMENT
      ) {
        throw new BadRequestException(
          `"${item.name}" is not a feed or supplement item and cannot be recorded as flock consumption.`,
        );
      }
      if (item.category === StockCategory.FEED && item.unit !== StockUnit.KG) {
        throw new BadRequestException(
          `Feed item "${item.name}" must use KG as its tracking unit.`,
        );
      }
      if (
        !Number.isFinite(Number(line.quantity)) ||
        Number(line.quantity) <= 0
      ) {
        throw new BadRequestException(
          'Consumption quantity must be greater than zero.',
        );
      }
      return manager.getRepository(FlockRecordConsumption).create({
        flockRecordId,
        itemId: item.id,
        item,
        quantity: Number(line.quantity),
        notes: line.notes?.trim() || null,
      });
    });
  }

  private applyFarmFilters<T extends object>(
    qb: SelectQueryBuilder<T>,
    farmId: string,
    query: FarmFlockRecordsQueryDto,
  ): void {
    qb.where('h.farmId = :farmId', { farmId });

    if (query.flockId) {
      qb.andWhere('r.flockId = :flockId', { flockId: query.flockId });
    }
    if (query.houseId) {
      qb.andWhere('h.id = :houseId', { houseId: query.houseId });
    }
    if (query.createdById) {
      qb.andWhere('r.createdById = :createdById', {
        createdById: query.createdById,
      });
    }
    if (query.from) {
      qb.andWhere('r.recordDate >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('r.recordDate <= :to', { to: query.to });
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ ONE
  // Now checks farmId against the flock's own farm — the original left
  // this open, so any authenticated user who guessed a recordId could
  // read a record belonging to a flock outside the farm in the URL.
  // ═══════════════════════════════════════════════════════════════════════

  async getRecord(
    recordId: string,
    flockId: string,
    farmId: string,
  ): Promise<FlockRecord> {
    const record = await this.recordRepo.findOne({
      where: { id: recordId },
      relations: {
        flock: { house: true },
        eggCollection: true,
        growthRecord: true,
        consumptions: { item: true },
        createdBy: true,
        submittedBy: true,
        reviewedBy: true,
      },
    });

    if (!record) {
      throw new NotFoundException(`Flock record ${recordId} not found`);
    }

    if (record.flock.id !== flockId) {
      throw new ForbiddenException(
        'This flock record does not belong to the specified flock',
      );
    }

    if (record.flock.house.farmId !== farmId) {
      throw new ForbiddenException(
        'This flock record does not belong to the specified farm',
      );
    }

    return record;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // UPDATE
  //
  // Status rules:
  //  - DRAFT / FLAGGED: editable by the record's own author, or the owner.
  //    No population effect — nothing was ever applied yet.
  //  - SUBMITTED: only the farm owner can override-edit. Resets to DRAFT
  //    (see below) so it goes through review again rather than being
  //    approved against stale numbers.
  //  - APPROVED: only the farm owner can override-edit. Population WAS
  //    already applied, so the delta between old and new numbers is
  //    applied immediately, same as the old always-on behavior — but now
  //    only for this one status.
  //  - Any edit while not already APPROVED resets status to DRAFT and
  //    clears submittedAt. This is a generalization of the flagged→draft
  //    arrow to the submitted case too (an owner-edited submitted record
  //    shouldn't get approved against numbers the reviewer never actually
  //    saw).
  //  - Review context (reviewedById/reviewedAt/reviewNote) is cleared ONLY
  //    when the edited record was SUBMITTED. For FLAGGED and DRAFT it is
  //    kept until the next review, so the reviewer's note survives repeated
  //    saves while the author is fixing the record.
  //  - `submit: true` on an edit (not-yet-approved records only) saves and
  //    submits in the same transaction — the "Save & resubmit" path for a
  //    flagged record. Ignored for APPROVED records.
  // ═══════════════════════════════════════════════════════════════════════

  async updateRecord(
    recordId: string,
    flockId: string,
    farmId: string,
    actor: RecordActor,
    dto: UpdateFlockRecordDto,
  ): Promise<FlockRecord> {
    const existing = await this.getRecord(recordId, flockId, farmId);

    if (!canEdit(existing, actor)) {
      throw new ForbiddenException('You cannot edit this record');
    }

    const flock = await this.flockService.getFlock(existing.flockId, farmId);

    this.assertFlockCanReceiveRecords(flock);
    this.validateProductionData(flock, dto);

    const wasApproved = existing.status === RecordStatus.APPROVED;

    // ─────────────────────────────────────────────────────────────────────
    // POPULATION
    // ─────────────────────────────────────────────────────────────────────

    const oldPopulationReduction =
      existing.mortalityCount + existing.cullingCount;
    const newMortalityCount = dto.mortalityCount ?? existing.mortalityCount;
    const newCullingCount = dto.cullingCount ?? existing.cullingCount;
    const newSickCount = dto.sickCount ?? existing.sickCount;
    const newPopulationReduction = newMortalityCount + newCullingCount;

    this.validateCulling(
      newCullingCount,
      dto.cullingReason ?? existing.cullingReason ?? undefined,
    );

    const populationDelta = newPopulationReduction - oldPopulationReduction;

    // Only meaningful when the change is actually live (already approved).
    // For a not-yet-approved record, its numbers haven't touched the
    // flock's currentCount yet, so this check must be skipped — otherwise
    // an editor gets a confusing "below zero" error for a change that
    // hasn't happened yet.
    if (
      wasApproved &&
      populationDelta > 0 &&
      populationDelta > flock.currentCount
    ) {
      throw new BadRequestException(
        'Population change would reduce the flock below zero',
      );
    }

    if (!wasApproved) {
      this.validatePopulationChange(
        flock,
        newMortalityCount,
        newCullingCount,
        newSickCount,
      );
    }

    const morningEggs =
      dto.eggCollection?.morning !== undefined
        ? resolveEggCount(dto.eggCollection.morning)
        : undefined;
    const afternoonEggs =
      dto.eggCollection?.afternoon !== undefined
        ? resolveEggCount(dto.eggCollection.afternoon)
        : undefined;
    const eveningEggs =
      dto.eggCollection?.evening !== undefined
        ? resolveEggCount(dto.eggCollection.evening)
        : undefined;

    const resolvedWeightKg = dto.growthRecord
      ? resolveAverageWeightKg(dto.growthRecord)
      : undefined;

    if (
      dto.growthRecord &&
      resolvedWeightKg === null &&
      !existing.growthRecord
    ) {
      throw new BadRequestException(
        'averageWeightKg or totalSampleWeightKg + sampleSize is required to create a growth record',
      );
    }

    let updateManager: EntityManager | undefined;
    const updated = await this.dataSource.transaction(async (manager) => {
      updateManager = manager;
      const recordRepo = manager.getRepository(FlockRecord);

      // Serialize concurrent edits/reviews of this record. Locked via a
      // bare id select (not findOne with relations) because Postgres
      // rejects FOR UPDATE across an outer join.
      await manager
        .createQueryBuilder(FlockRecord, 'r')
        .select('r.id')
        .setLock('pessimistic_write')
        .where('r.id = :recordId', { recordId })
        .getOne();

      const record = await recordRepo.findOne({
        where: { id: recordId },
        relations: {
          eggCollection: true,
          growthRecord: true,
          consumptions: { item: true },
        },
      });

      if (!record) {
        throw new NotFoundException(`Flock record ${recordId} not found`);
      }

      const originalConsumptionSignature = this.consumptionSignature(
        record.consumptions ?? [],
      );
      const originalRecordDay = toDayString(record.recordDate);

      // The permission check, population delta and workflow reset above
      // were all computed from `existing`. If the record moved on since
      // (reviewed, submitted, edited by someone else), those numbers are
      // stale — fail loudly instead of applying a wrong delta.
      if (record.status !== existing.status) {
        throw new ConflictException(
          'This record changed while you were editing — reload and try again',
        );
      }

      // If supplied, the array replaces the complete consumption list.
      // Omitted means unchanged; [] explicitly clears all lines.
      const previousLines = record.consumptions ?? [];
      const hadFeedLines = previousLines.some(
        (line) => line.item?.category === StockCategory.FEED,
      );
      let hasFeedLines = hadFeedLines;

      if (dto.consumptions !== undefined) {
        await manager
          .getRepository(FlockRecordConsumption)
          .delete({ flockRecordId: recordId });
        const rows = await this.buildConsumptionRows(
          manager,
          farmId,
          recordId,
          dto.consumptions ?? [],
          new Set(previousLines.map((line) => line.itemId)),
        );
        if (rows.length) {
          await manager.getRepository(FlockRecordConsumption).save(rows);
        }
        hasFeedLines = rows.some(
          (row) => row.item.category === StockCategory.FEED,
        );
        if (hasFeedLines) {
          // Feed lines are authoritative for the aggregate.
          record.feedConsumedKg = this.sumFeedConsumptionKg(rows);
        } else if (hadFeedLines && dto.feedConsumedKg === undefined) {
          // The feed item was removed: the old derived total no longer has a
          // source, so the farmer has to say how much feed was used.
          throw new BadRequestException(
            'Enter the feed used now that the inventory feed item was removed',
          );
        }
        // The loaded `consumptions` collection is stale now (we just replaced
        // the rows), so the parent save must not touch the relation at all.
        // Leave it UNDEFINED. Do NOT assign `[]`: TypeORM reads that as "this
        // record now has no lines", finds the rows we just inserted, treats
        // them as orphans and tries to NULLIFY their flockRecordId, which
        // violates the NOT NULL constraint.
        delete (record as Partial<FlockRecord>).consumptions;
      }

      // ── DATE ──────────────────────────────────────────────────────
      if (dto.recordDate !== undefined) {
        const currentDate = this.toDateString(record.recordDate);

        if (dto.recordDate !== currentDate) {
          this.assertRecordDateAllowed(dto.recordDate);
          const newRecordDate = this.toRecordDate(dto.recordDate);
          const duplicate = await recordRepo.findOne({
            where: { flockId: record.flockId, recordDate: newRecordDate },
          });

          if (duplicate) {
            throw new ConflictException(
              `A flock record already exists for ${dto.recordDate}`,
            );
          }

          record.recordDate = newRecordDate;
        }
      }

      // ── POPULATION ────────────────────────────────────────────────
      record.mortalityCount = newMortalityCount;
      record.cullingCount = newCullingCount;

      if (dto.cullingReason !== undefined) {
        record.cullingReason = dto.cullingReason.trim() || null;
      }

      // ── FEED ──────────────────────────────────────────────────────
      if (dto.feedConsumedKg !== undefined) {
        if (hasFeedLines) {
          if (dto.consumptions === undefined) {
            // Changing the total alone would leave it disagreeing with the
            // stock actually deducted.
            throw new BadRequestException(
              "This record's feed comes from its inventory lines — change the lines instead of the total",
            );
          }
          // Lines were supplied too: the derived total above stands.
        } else {
          record.feedConsumedKg = dto.feedConsumedKg;
        }
      }
      if (dto.feedType !== undefined) {
        record.feedType = dto.feedType.trim() || null;
      }

      // ── WATER ─────────────────────────────────────────────────────
      if (dto.waterConsumedLitres !== undefined) {
        record.waterConsumedLitres = dto.waterConsumedLitres;
      }

      // ── EGG COLLECTION ────────────────────────────────────────────
      if (dto.eggCollection) {
        if (!record.eggCollection) {
          record.eggCollection = new EggCollection();
        }
        if (morningEggs !== undefined)
          record.eggCollection.morningEggs = morningEggs;
        if (afternoonEggs !== undefined)
          record.eggCollection.afternoonEggs = afternoonEggs;
        if (eveningEggs !== undefined)
          record.eggCollection.eveningEggs = eveningEggs;
      }

      // ── GROWTH RECORD ─────────────────────────────────────────────
      if (dto.growthRecord) {
        if (!record.growthRecord) {
          record.growthRecord = Object.assign(new GrowthRecord(), {
            averageWeightKg: resolvedWeightKg,
          });
        } else if (
          resolvedWeightKg !== null &&
          resolvedWeightKg !== undefined
        ) {
          record.growthRecord.averageWeightKg = resolvedWeightKg;
        }
        if (dto.growthRecord.sampleSize !== undefined) {
          record.growthRecord.sampleSize = dto.growthRecord.sampleSize;
        } else if (dto.growthRecord.averageWeightKg !== undefined) {
          // A directly-entered average replaces the old figure, so the old
          // sample size no longer describes it — don't leave them mismatched.
          record.growthRecord.sampleSize = null;
        }
        if (dto.growthRecord.notes !== undefined) {
          record.growthRecord.notes = dto.growthRecord.notes.trim() || null;
        }
      }

      // ── HEALTH ────────────────────────────────────────────────────
      if (dto.sickCount !== undefined) {
        record.sickCount = dto.sickCount;
      }
      if (dto.healthNotes !== undefined) {
        record.healthNotes = dto.healthNotes.trim() || null;
      }

      // ── ENVIRONMENT ───────────────────────────────────────────────
      if (dto.houseTemperatureCelsius !== undefined) {
        record.houseTemperatureCelsius = dto.houseTemperatureCelsius;
      }

      // ── NOTES ─────────────────────────────────────────────────────
      if (dto.notes !== undefined) {
        record.notes = dto.notes.trim() || null;
      }

      // ── WORKFLOW ──────────────────────────────────────────────────
      if (!wasApproved) {
        record.status = RecordStatus.DRAFT;
        record.submittedAt = null;

        // Clear review context only when an edited record was SUBMITTED
        // (never reviewed). For FLAGGED and DRAFT, keep the reviewer's note
        // until the record is re-reviewed, so a second save doesn't wipe it.
        // The UI shows "Was flagged by X at Y: note" until then.
        if (existing.status === RecordStatus.SUBMITTED) {
          record.reviewedById = null;
          record.reviewedAt = null;
          record.reviewNote = null;
        }

        // One-step "Save & resubmit". Permission is checked against the
        // locked, fresh `record`; a throw here rolls the whole edit back.
        if (dto.submit) {
          if (!canSubmit(record, actor)) {
            throw new ForbiddenException('You cannot submit this record');
          }
          this.assertExistingRecordNotInFuture(record.recordDate, 'submitted');
          record.status = RecordStatus.SUBMITTED;
          record.submittedById = actor.id;
          record.submittedAt = new Date();
        }
      }

      let savedRecord: FlockRecord;
      try {
        savedRecord = await recordRepo.save(record);
      } catch (error) {
        if (this.isUniqueViolation(error) && dto.recordDate !== undefined) {
          throw new ConflictException(
            `A flock record already exists for ${dto.recordDate}`,
          );
        }
        throw error;
      }

      if (wasApproved && populationDelta !== 0) {
        await this.flockService.adjustPopulation(
          record.flockId,
          -populationDelta,
          manager,
        );
      }

      if (wasApproved) {
        const latestConsumptions = await manager
          .getRepository(FlockRecordConsumption)
          .find({ where: { flockRecordId: recordId } });
        const consumptionChanged =
          dto.consumptions !== undefined &&
          this.consumptionSignature(latestConsumptions) !==
            originalConsumptionSignature;
        const recordDateChanged =
          toDayString(savedRecord.recordDate) !== originalRecordDay;

        if (consumptionChanged || recordDateChanged) {
          await this.syncApprovedRecordInventory(
            manager,
            { ...savedRecord, consumptions: latestConsumptions } as FlockRecord,
            farmId,
            actor.id,
          );
        }
      }

      return savedRecord;
    });

    if (updateManager) {
      await this.inventoryService.flushEvents(updateManager);
    }

    this.emitChanged(
      farmId,
      flockId,
      recordId,
      dto.submit && !wasApproved ? 'submitted' : 'updated',
    );

    return this.getRecord(recordId, flockId, farmId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // DELETE
  // Only reverses population if it was actually applied — i.e. only for
  // an APPROVED record. Deleting a draft/submitted/flagged record must
  // NOT add birds back that were never subtracted.
  // ═══════════════════════════════════════════════════════════════════════

  async deleteRecord(
    recordId: string,
    flockId: string,
    farmId: string,
    actor: RecordActor,
  ): Promise<{ message: string }> {
    const existing = await this.getRecord(recordId, flockId, farmId);

    if (!canDelete(existing, actor)) {
      throw new ForbiddenException('You cannot delete this record');
    }

    const flock = await this.flockService.getFlock(existing.flockId, farmId);
    this.assertFlockCanReceiveRecords(flock);

    const wasApproved = existing.status === RecordStatus.APPROVED;
    const populationReduction = existing.mortalityCount + existing.cullingCount;

    let deleteManager: EntityManager | undefined;
    await this.dataSource.transaction(async (manager) => {
      deleteManager = manager;
      const recordRepo = manager.getRepository(FlockRecord);

      // Match the record-first lock order used by approval and editing before
      // touching inventory rows; this avoids a record/stock lock inversion.
      await manager
        .createQueryBuilder(FlockRecord, 'r')
        .select('r.id')
        .setLock('pessimistic_write')
        .where('r.id = :recordId', { recordId })
        .getOne();

      const record = await recordRepo.findOne({ where: { id: recordId } });

      if (!record) {
        throw new NotFoundException(`Flock record ${recordId} not found`);
      }
      if (record.status !== existing.status) {
        throw new ConflictException(
          'This record changed while you were deleting it — reload and try again',
        );
      }

      if (wasApproved) {
        await this.inventoryService.voidConsumptionsForSource(
          farmId,
          StockConsumptionSource.FLOCK_RECORD,
          recordId,
          actor.id,
          'Approved flock record deleted',
          manager,
        );
      }

      await recordRepo.remove(record);

      if (wasApproved && populationReduction > 0) {
        await this.flockService.adjustPopulation(
          record.flockId,
          populationReduction,
          manager,
        );
      }
    });

    if (deleteManager) {
      await this.inventoryService.flushEvents(deleteManager);
    }

    this.emitChanged(farmId, flockId, recordId, 'deleted');

    return { message: `Flock record ${recordId} deleted successfully` };
  }

  /** Stable comparison for approved-record edits; decimal columns may be strings. */
  private consumptionSignature(
    rows: Array<Pick<FlockRecordConsumption, 'itemId' | 'quantity' | 'notes'>>,
  ): string {
    return rows
      .map(
        (row) =>
          `${row.itemId}:${Number(row.quantity).toFixed(3)}:${row.notes ?? ''}`,
      )
      .sort()
      .join('|');
  }

  /**
   * Rebuilds the complete inventory effect for one approved flock record.
   * Old source rows are voided first so removed item lines are also reversed.
   * The caller owns the transaction and must flush inventory events after commit.
   */
  private async syncApprovedRecordInventory(
    manager: EntityManager,
    record: Pick<FlockRecord, 'id' | 'flockId' | 'recordDate'> & {
      consumptions?: FlockRecordConsumption[];
    },
    farmId: string,
    userId: string,
  ): Promise<void> {
    // The consumption is dated to the record's day. Inventory itself rejects
    // future dates and skips lots that were already expired on that day.
    const recordDay = toDayString(record.recordDate);

    await this.inventoryService.voidConsumptionsForSource(
      farmId,
      StockConsumptionSource.FLOCK_RECORD,
      record.id,
      userId,
      'Rebuilding inventory consumption from approved flock record',
      manager,
    );

    const rows = [...(record.consumptions ?? [])].sort((a, b) =>
      a.itemId.localeCompare(b.itemId),
    );
    for (const row of rows) {
      await this.inventoryService.syncConsumptionForSource(
        {
          farmId,
          itemId: row.itemId,
          quantity: Number(row.quantity),
          consumptionDate: recordDay,
          userId,
          flockId: record.flockId,
          sourceType: StockConsumptionSource.FLOCK_RECORD,
          sourceId: record.id,
          reason: 'Flock daily record',
          notes: row.notes ?? null,
        },
        manager,
      );
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ANALYTICS SUPPORT — APPROVED records only.
  // These feed dashboards, KPIs and revenue/cost totals — data nobody has
  // confirmed shouldn't be able to move a farmer's numbers. The original
  // queries here had no status filter at all; that's now the single most
  // important line in each of them.
  // ═══════════════════════════════════════════════════════════════════════

  async getCumulativeStats(
    flockId: string,
    farmId: string,
  ): Promise<{
    totalMortality: number;
    totalCulls: number;
    totalFeedKg: number;
    recordCount: number;
  }> {
    await this.flockService.getFlock(flockId, farmId);

    const result = await this.recordRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.mortalityCount), 0)', 'totalMortality')
      .addSelect('COALESCE(SUM(r.cullingCount), 0)', 'totalCulls')
      .addSelect('COALESCE(SUM(r.feedConsumedKg), 0)', 'totalFeedKg')
      .addSelect('COUNT(*)', 'recordCount')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .getRawOne();

    return {
      totalMortality: parseInt(result.totalMortality, 10),
      totalCulls: parseInt(result.totalCulls, 10),
      totalFeedKg: parseFloat(result.totalFeedKg),
      recordCount: parseInt(result.recordCount, 10),
    };
  }

  async getEggStats(
    flockId: string,
    farmId: string,
  ): Promise<{ totalEggs: number }> {
    await this.flockService.getFlock(flockId, farmId);

    const result = await this.recordRepo
      .createQueryBuilder('r')
      .leftJoin('r.eggCollection', 'egg')
      .select('COALESCE(SUM(egg.morningEggs), 0)', 'morning')
      .addSelect('COALESCE(SUM(egg.afternoonEggs), 0)', 'afternoon')
      .addSelect('COALESCE(SUM(egg.eveningEggs), 0)', 'evening')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .getRawOne();

    return {
      totalEggs:
        parseInt(result.morning, 10) +
        parseInt(result.afternoon, 10) +
        parseInt(result.evening, 10),
    };
  }

  async getWeightStats(
    flockId: string,
    farmId: string,
  ): Promise<{
    firstWeighedRecord: { recordDate: Date; averageWeightKg: number } | null;
    latestWeighedRecord: { recordDate: Date; averageWeightKg: number } | null;
  }> {
    await this.flockService.getFlock(flockId, farmId);

    const firstWeighed = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.growthRecord', 'growth')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .orderBy('r.recordDate', 'ASC')
      .getOne();

    const latestWeighed = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.growthRecord', 'growth')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .orderBy('r.recordDate', 'DESC')
      .getOne();

    return {
      firstWeighedRecord: firstWeighed?.growthRecord
        ? {
            recordDate: firstWeighed.recordDate,
            averageWeightKg: firstWeighed.growthRecord.averageWeightKg,
          }
        : null,
      latestWeighedRecord: latestWeighed?.growthRecord
        ? {
            recordDate: latestWeighed.recordDate,
            averageWeightKg: latestWeighed.growthRecord.averageWeightKg,
          }
        : null,
    };
  }

  async getCullingReasonBreakdown(
    flockId: string,
    farmId: string,
  ): Promise<{ reason: string; count: number }[]> {
    await this.flockService.getFlock(flockId, farmId);

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .select("COALESCE(r.cullingReason, 'unspecified')", 'reason')
      .addSelect('SUM(r.cullingCount)', 'count')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .andWhere('r.cullingCount > 0')
      .groupBy('r.cullingReason')
      .getRawMany();

    return rows.map((row) => ({
      reason: row.reason,
      count: parseInt(row.count, 10),
    }));
  }

  /** Deliberately NOT status-filtered — this feeds an activity feed, where
   *  seeing "Pen A: draft saved" is informative, not a confirmed number. */
  async getRecentRecords(
    flockId: string,
    farmId: string,
    limit = 14,
  ): Promise<FlockRecord[]> {
    await this.flockService.getFlock(flockId, farmId);

    return this.recordRepo.find({
      where: { flockId },
      order: { recordDate: 'DESC' },
      take: limit,
    });
  }

  /**
   * Returns only approved records for analytics. Unlike getRecentRecords(),
   * this eagerly loads the metric relations consumed by FlockAnalyticsService.
   */
  async getRecentApprovedRecords(
    flockId: string,
    farmId: string,
    limit = 14,
  ): Promise<FlockRecord[]> {
    await this.flockService.getFlock(flockId, farmId);

    return this.recordRepo.find({
      where: {
        flockId,
        status: RecordStatus.APPROVED,
      },
      relations: {
        eggCollection: true,
        growthRecord: true,
      },
      order: {
        recordDate: 'DESC',
      },
      take: limit,
    });
  }

  /**
   * Approved records for one flock inside an inclusive date window.
   *
   * Analytics that describe a *reporting period* must not be fed by "the last
   * N approved records": those N can all predate the period, which makes stale
   * data look current. This is the date-bounded equivalent of
   * getRecentApprovedRecords(), APPROVED only, ordered oldest → newest.
   */
  async getApprovedRecordsBetween(
    flockId: string,
    farmId: string,
    from: string,
    to: string,
  ): Promise<FlockRecord[]> {
    await this.flockService.getFlock(flockId, farmId);
    this.assertValidDateRange(from, to);

    return this.recordRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.eggCollection', 'egg')
      .leftJoinAndSelect('r.growthRecord', 'growth')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .andWhere('r.recordDate BETWEEN :from AND :to', { from, to })
      .orderBy('r.recordDate', 'ASC')
      .getMany();
  }

  async getCumulativeLossBefore(
    flockId: string,
    farmId: string,
    beforeDate: Date,
  ): Promise<{ mortality: number; culls: number }> {
    await this.flockService.getFlock(flockId, farmId);

    const result = await this.recordRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.mortalityCount), 0)', 'mortality')
      .addSelect('COALESCE(SUM(r.cullingCount), 0)', 'culls')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status = :status', { status: RecordStatus.APPROVED })
      .andWhere('r.recordDate < :beforeDate', { beforeDate })
      .getRawOne();

    return {
      mortality: parseInt(result.mortality, 10),
      culls: parseInt(result.culls, 10),
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // FLOCK SIGNALS — health reads flock context from the records module API
  // instead of reaching into the Flock repository directly.
  // ═══════════════════════════════════════════════════════════════════════

  async getFlockForSignal(flockId: string): Promise<Flock | null> {
    return this.dataSource.getRepository(Flock).findOne({
      where: { id: flockId },
      relations: { house: true },
    });
  }

  async listActiveFlockIds(
    afterId: string | null,
    limit: number,
  ): Promise<string[]> {
    const qb = this.dataSource
      .getRepository(Flock)
      .createQueryBuilder('f')
      .select('f.id', 'id')
      .where('f.status = :status', { status: FlockStatus.ACTIVE })
      .orderBy('f.id', 'ASC')
      .limit(limit);

    if (afterId) {
      qb.andWhere('f.id > :afterId', { afterId });
    }

    const rows = await qb.getRawMany<{ id: string }>();
    return rows.map((row) => row.id);
  }

  async getLastRecordDatesForFlocks(flockIds: string[]): Promise<
    Array<{
      flockId: string;
      lastRecordDate: string;
      lastSubmittedDate: string | null;
    }>
  > {
    if (!flockIds.length) return [];

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .select('r.flockId', 'flockId')
      .addSelect('MAX(r.recordDate)', 'lastRecordDate')
      .addSelect(
        'MAX(r.recordDate) FILTER (WHERE r.status IN (:...usable))',
        'lastSubmittedDate',
      )
      .where('r.flockId IN (:...flockIds)', { flockIds })
      .setParameter('usable', [RecordStatus.SUBMITTED, RecordStatus.APPROVED])
      .groupBy('r.flockId')
      .getRawMany<{
        flockId: string;
        lastRecordDate: string | Date;
        lastSubmittedDate: string | Date | null;
      }>();

    return rows.map((row) => ({
      flockId: row.flockId,
      lastRecordDate: toDayString(row.lastRecordDate),
      lastSubmittedDate: row.lastSubmittedDate
        ? toDayString(row.lastSubmittedDate)
        : null,
    }));
  }

  // ═══════════════════════════════════════════════════════════════════════
  // PRIVATE HELPERS
  // ═══════════════════════════════════════════════════════════════════════

  /** Single normalization point for a "YYYY-MM-DD" DTO string → stored
   *  Date. The old code built this two different ways (once for the
   *  duplicate check, once for the actual save) — they could diverge for
   *  non-strict-date input and let a duplicate slip past the friendly
   *  ConflictException into a raw DB constraint error. */
  private toRecordDate(dateString: string): Date {
    return new Date(`${dateString}T00:00:00.000Z`);
  }

  /** Every YYYY-MM-DD from `start` to `end` inclusive, ascending. */
  private enumerateDays(start: string, end: string): string[] {
    const days: string[] = [];
    const cursor = this.toRecordDate(start);
    const last = this.toRecordDate(end);
    while (cursor <= last) {
      days.push(cursor.toISOString().slice(0, 10));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return days;
  }

  /** Postgres unique_violation. TypeORM copies driver fields onto the error
   *  and also keeps the raw one on `driverError`; check both. */
  private isUniqueViolation(error: unknown): boolean {
    const e = error as { code?: string; driverError?: { code?: string } };
    return e?.code === '23505' || e?.driverError?.code === '23505';
  }

  /** A guarded UPDATE ... WHERE status = <expected> that matched nothing
   *  means someone else moved the record first. */
  private assertTransitionApplied(affected: number | null | undefined): void {
    if (!affected) {
      throw new ConflictException(
        'This record was changed by someone else — reload and try again',
      );
    }
  }

  private assertValidDateRange(from?: string, to?: string): void {
    if (from && to && from > to) {
      throw new BadRequestException('`from` cannot be after `to`');
    }
  }

  /** Accepts the string a `date` column returns as well as a Date. */
  private toDateString(date: string | Date): string {
    return toDayString(date);
  }

  /**
   * Gate for a date a client is trying to SET (create, or change on update).
   *
   *  1. It must be a real calendar day in YYYY-MM-DD. `2026-02-31` is
   *     rejected rather than quietly stored as 3 March.
   *  2. It cannot be after today ON THE FARM'S CALENDAR. Today is allowed:
   *     farmers log in the evening for the day that is still in progress.
   *
   * A record describes something that has happened. A future-dated one is
   * either a typo or a placeholder, and either way it corrupts "did this
   * flock log today?" and everything built on the latest record.
   */
  private assertRecordDateAllowed(dateString: string): void {
    if (!isStrictIsoDate(dateString)) {
      throw new BadRequestException(
        'recordDate must be a real calendar date in YYYY-MM-DD format',
      );
    }
    const today = todayInFarmTimezone();
    if (dateString > today) {
      throw new BadRequestException(
        `recordDate ${dateString} is in the future — today on this farm is ${today}. ` +
          `A record can only be for today or an earlier day.`,
      );
    }
  }

  /**
   * Gate for a record ALREADY in the database. Catches rows saved before
   * assertRecordDateAllowed existed, so they can't be pushed into the numbers
   * (submit) or applied to the flock (approve) — without needing a data fix
   * to ship first.
   */
  private assertExistingRecordNotInFuture(
    recordDate: string | Date,
    action: 'submitted' | 'approved',
  ): void {
    const day = toDayString(recordDate);
    const today = todayInFarmTimezone();
    if (day > today) {
      throw new ConflictException(
        `This record is dated ${day}, which is in the future (today on this farm is ${today}). ` +
          `Change its date before it can be ${action}.`,
      );
    }
  }

  /**
   * Tell interested modules (health) that a record's visible data changed.
   *
   * Call ONLY after the write has committed, so a listener that re-reads the
   * record sees the new state. Never throws: a listener problem must not
   * fail a record the farmer has already saved.
   */
  private emitChanged(
    farmId: string,
    flockId: string,
    recordId: string,
    reason: FlockRecordChangeReason,
  ): void {
    const event: FlockRecordChangedEvent = {
      farmId,
      flockId,
      recordId,
      reason,
    };
    try {
      this.eventEmitter.emit(FLOCK_RECORD_CHANGED, event);
    } catch (error) {
      this.logger.error(
        `Listener failed for ${FLOCK_RECORD_CHANGED} (${reason}) on record ${recordId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private assertFlockCanReceiveRecords(flock: Flock): void {
    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException(
        'A closed flock cannot receive production records',
      );
    }
  }

  /** Mortality + culls + sick birds all draw from the same living
   *  population — sickCount previously had no ceiling at all. */
  private validatePopulationChange(
    flock: Flock,
    mortalityCount: number,
    cullingCount: number,
    sickCount: number,
  ): void {
    const reduction = mortalityCount + cullingCount;

    if (reduction > flock.currentCount) {
      throw new BadRequestException(
        `Population reduction (${reduction}) cannot exceed the flock's current population (${flock.currentCount})`,
      );
    }

    if (sickCount > flock.currentCount) {
      throw new BadRequestException(
        `Sick bird count (${sickCount}) cannot exceed the flock's current population (${flock.currentCount})`,
      );
    }
  }

  private validateCulling(cullingCount: number, cullingReason?: string): void {
    if (cullingCount > 0 && !cullingReason?.trim()) {
      throw new BadRequestException(
        'Culling reason is required when culling birds',
      );
    }

    if (cullingCount === 0 && cullingReason?.trim()) {
      throw new BadRequestException(
        'Culling reason cannot be provided when culling count is zero',
      );
    }
  }

  private validateProductionData(
    flock: Flock,
    dto: CreateFlockRecordDto | UpdateFlockRecordDto,
  ): void {
    const capabilities = FLOCK_CAPABILITIES[flock.type];

    const hasEggData = dto.eggCollection !== undefined;
    const hasGrowthData = dto.growthRecord !== undefined;

    if (hasEggData && !capabilities.includes(FlockCapability.EGG_PRODUCTION)) {
      throw new BadRequestException(
        `Egg collection cannot be recorded for a ${flock.type} flock`,
      );
    }

    if (
      hasGrowthData &&
      !capabilities.includes(FlockCapability.GROWTH_TRACKING)
    ) {
      throw new BadRequestException(
        `Growth data cannot be recorded for a ${flock.type} flock`,
      );
    }
  }

  async getRecordsForSignal(
    flockId: string,
    from: string,
    asOf: string,
  ): Promise<FlockRecord[]> {
    return this.recordRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.eggCollection', 'egg')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.status IN (:...statuses)', {
        statuses: [RecordStatus.SUBMITTED, RecordStatus.APPROVED],
      })
      .andWhere('r.recordDate BETWEEN :from AND :asOf', { from, asOf })
      .orderBy('r.recordDate', 'ASC')
      .getMany();
  }

  async getRecordedFlocksForSignal(
    flockIds: string[],
    date: string,
  ): Promise<{ flockId: string }[]> {
    if (!flockIds.length) return [];

    return this.recordRepo
      .createQueryBuilder('r')
      .select('DISTINCT r.flockId', 'flockId')
      .where('r.flockId IN (:...flockIds)', { flockIds })
      .andWhere('r.recordDate = :date', { date })
      .getRawMany<{ flockId: string }>();
  }

  /**
   * Egg totals per flock over [from, to] (inclusive farm-calendar days), for
   * many flocks in ONE query. Built for cross-farm dashboards.
   *
   * `eggs` and `approvedDays` count APPROVED records only: the rule every
   * analytics query follows, because approval is what applies a record to the
   * flock. `awaitingApprovalDays` counts egg records in the same window that
   * are not approved yet (draft, submitted or flagged), so a caller can tell a
   * real dip from review lag. Flocks with no egg records in the window are
   * simply absent from the result.
   */
  async getEggTotalsForFlocks(
    flockIds: string[],
    from: string,
    to: string,
  ): Promise<
    Array<{
      flockId: string;
      eggs: number;
      approvedDays: number;
      awaitingApprovalDays: number;
      awaitingEggs: number;
    }>
  > {
    if (!flockIds.length) return [];

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoin('r.eggCollection', 'egg')
      .select('r.flockId', 'flockId')
      .addSelect(
        `COALESCE(SUM(COALESCE(egg.morningEggs, 0) + COALESCE(egg.afternoonEggs, 0) + COALESCE(egg.eveningEggs, 0)) FILTER (WHERE r.status = :approved), 0)`,
        'eggs',
      )
      .addSelect(`COUNT(*) FILTER (WHERE r.status = :approved)`, 'approvedDays')
      .addSelect(
        `COUNT(*) FILTER (WHERE r.status IN (:...awaiting))`,
        'awaitingApprovalDays',
      )
      .where('r.flockId IN (:...flockIds)', { flockIds })
      .andWhere('r.recordDate BETWEEN :from AND :to', { from, to })
      .setParameters({
        approved: RecordStatus.APPROVED,
        awaiting: [
          RecordStatus.DRAFT,
          RecordStatus.SUBMITTED,
          RecordStatus.FLAGGED,
        ],
      })
      .groupBy('r.flockId')
      .getRawMany<{
        flockId: string;
        eggs: string;
        approvedDays: string;
        awaitingApprovalDays: string;
        awaitingEggs: string;
      }>();

    return rows.map((row) => ({
      flockId: row.flockId,
      eggs: Number(row.eggs),
      approvedDays: Number(row.approvedDays),
      awaitingApprovalDays: Number(row.awaitingApprovalDays),
      awaitingEggs: Number(row.awaitingEggs),
    }));
  }
}
