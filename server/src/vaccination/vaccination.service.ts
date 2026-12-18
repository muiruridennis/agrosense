// vaccination/vaccination.service.ts

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { FlockService } from '../flock/flock.service';
import { Flock } from '../flock/entities/flock.entity';
import { FlockStatus } from '../flock/enums';

import { VaccinationRecord } from './entities/vaccination-record.entity';
import { VaccinationSchedule } from './entities/vaccination-schedule.entity';

import { CreateVaccinationRecordDto } from './dto/create-vaccination-record.dto';
import { UpdateVaccinationRecordDto } from './dto/update-vaccination-record.dto';
import { CreateVaccinationScheduleDto } from './dto/create-vaccination-schedule.dto';
import { UpdateVaccinationScheduleDto } from './dto/update-vaccination-schedule.dto';
import { RescheduleVaccinationScheduleDto } from './dto/reschedule-vaccination-schedule.dto';
import { CancelVaccinationScheduleDto } from './dto/cancel-vaccination-schedule.dto';
import {
  RecordListQueryDto,
  ScheduleListQueryDto,
} from './dto/vaccination-list-query.dto';

import { VaccinationStatus } from './enums/vaccination-status.enum';
import {
  VaccinationNotificationType,
  VACCINATION_SCHEDULE_REFERENCE_TYPE,
} from './enums/vaccination-notification-type.enum';

import { NotificationService } from '../notifications/notifications.service';
import { NotificationChannel } from '../notifications/entities/notification-delivery.entity';
import { NotificationPriority } from '../notifications/enums';

import { FarmMembersService } from '../farm-members/farm-members.service';
import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';

import {
  addDays,
  dayInFarmTimezone,
  toDayString,
  todayInFarmTimezone,
} from '../common/utils/farm-date.util';
import {
  AUTO_MATCH_WINDOW_DAYS,
  DUPLICATE_RECORD_WINDOW_SECONDS,
  LATE_COMPLETION_WINDOW_DAYS,
  MISSED_GRACE_PERIOD_DAYS,
  assertExpiryDay,
  assertScheduledDay,
  assertVaccinationDay,
  canLinkToMissed,
  chooseMatchingSchedule,
  effectiveTarget,
  graceDeadlineDay,
  isGraceExpired,
  normalizeText,
  normalizeVaccineName,
  resolveCoverage,
} from './vaccination-rules';
import {
  VaccinationActor,
  canEditRecord,
  canManageSchedule,
  canRecordVaccination,
  canVoidRecord,
} from './vaccination-permissions';

interface NotificationRecipient {
  userId: string;
  farmId: string;
  phoneNumber: string | null;
}

/** Per-sweep memo so a sweep over N schedules doesn't make 2N lookups. */
interface RecipientCache {
  byFlock: Map<string, NotificationRecipient | null>;
  ownerByFarm: Map<string, NotificationRecipient | null>;
}

const newRecipientCache = (): RecipientCache => ({
  byFlock: new Map(),
  ownerByFarm: new Map(),
});

const isUniqueViolation = (error: unknown): boolean => {
  const e = error as { code?: string; driverError?: { code?: string } };
  return e?.code === '23505' || e?.driverError?.code === '23505';
};

@Injectable()
export class VaccinationService {
  private readonly logger = new Logger(VaccinationService.name);

  /** Max rows loaded into memory per batch by the scheduler sweeps. */
  private readonly SCHEDULER_BATCH_SIZE = 200;

  constructor(
    @InjectRepository(VaccinationRecord)
    private readonly recordRepository: Repository<VaccinationRecord>,

    @InjectRepository(VaccinationSchedule)
    private readonly scheduleRepository: Repository<VaccinationSchedule>,

    private readonly flockService: FlockService,

    private readonly notificationService: NotificationService,

    private readonly farmMembersService: FarmMembersService,

    private readonly dataSource: DataSource,
  ) {}

  // ═══════════════════════════════════════════════════════════════════════
  // RECORDS — what was actually administered
  // ═══════════════════════════════════════════════════════════════════════

  async createRecord(
    flockId: string,
    farmId: string,
    actor: VaccinationActor,
    dto: CreateVaccinationRecordDto,
  ): Promise<VaccinationRecord> {
    if (!canRecordVaccination(actor)) throw new ForbiddenException();

    const flock = await this.flockService.getFlock(flockId, farmId);
    this.assertFlockCanReceiveVaccinations(flock);

    const vaccinationDay = dto.vaccinationDate;
    assertVaccinationDay(vaccinationDay);
    const expiryDay = dto.expiryDate ?? null;
    assertExpiryDay(vaccinationDay, expiryDay);
    this.validateBirdsVaccinated(flock, dto.birdsVaccinated);

    const vaccineKey = normalizeVaccineName(dto.vaccineName);

    // Offline retry: same clientRequestId → the original, no second record.
    if (dto.clientRequestId) {
      const prior = await this.recordRepository.findOne({
        where: { flockId, clientRequestId: dto.clientRequestId },
      });
      if (prior) return prior;
    }
    await this.assertNotDuplicateRecord(
      flockId,
      vaccineKey,
      vaccinationDay,
      dto,
    );

    let createdId: string;
    try {
      createdId = await this.dataSource.transaction(async (manager) => {
        let schedule: VaccinationSchedule | null;

        if (dto.scheduleId) {
          schedule = await this.lockSchedule(manager, dto.scheduleId);
          if (!schedule || schedule.flockId !== flockId) {
            throw new NotFoundException(
              `Vaccination schedule ${dto.scheduleId} not found`,
            );
          }
        } else {
          schedule = await this.findAndLockMatchingSchedule(
            manager,
            flockId,
            vaccineKey,
            vaccinationDay,
          );
        }

        if (!schedule) {
          schedule = await this.createAutoSchedule(
            manager,
            flock,
            actor,
            dto,
            vaccineKey,
            vaccinationDay,
          );
        }

        this.validateScheduleCanReceiveVaccinations(schedule, vaccinationDay);
        this.validateRecordMatchesSchedule(
          schedule,
          dto.vaccineName,
          dto.targetDisease ?? null,
        );
        this.validateCoverageLimit(
          schedule.vaccinatedBirds,
          dto.birdsVaccinated,
          effectiveTarget(schedule.targetBirds, flock.currentCount),
        );

        // A late record reopens a MISSED schedule (and restarts its grace period).
        this.reopenIfMissed(schedule);

        const repo = manager.getRepository(VaccinationRecord);
        const saved = await repo.save(
          repo.create({
            flockId,
            scheduleId: schedule.id,
            vaccineName: dto.vaccineName.trim(),
            targetDisease: dto.targetDisease?.trim() || null,
            vaccinationDate: vaccinationDay,
            dose: dto.dose?.trim() || null,
            route: dto.route,
            birdsVaccinated: dto.birdsVaccinated,
            batchNumber: dto.batchNumber?.trim() || null,
            expiryDate: expiryDay,
            administeredBy: dto.administeredBy?.trim() || null,
            notes: dto.notes?.trim() || null,
            recordedById: actor.id,
            clientRequestId: dto.clientRequestId ?? null,
          }),
        );

        await this.recalculateScheduleCoverage(
          manager,
          schedule,
          flock.currentCount,
        );
        return saved.id;
      });
    } catch (error) {
      // Lost a clientRequestId race with a concurrent retry → hand back the original.
      if (isUniqueViolation(error) && dto.clientRequestId) {
        const prior = await this.recordRepository.findOne({
          where: { flockId, clientRequestId: dto.clientRequestId },
        });
        if (prior) return prior;
      }
      throw error;
    }

    return this.recordRepository.findOneOrFail({
      where: { id: createdId },
      relations: { schedule: true },
    });
  }

  async findRecords(
    flockId: string,
    farmId: string,
    query: RecordListQueryDto = {},
  ): Promise<VaccinationRecord[]> {
    await this.flockService.getFlock(flockId, farmId);

    const qb = this.recordRepository
      .createQueryBuilder('record')
      .leftJoinAndSelect('record.schedule', 'schedule')
      .where('record.flockId = :flockId', { flockId })
      .andWhere('record.voidedAt IS NULL') // voided records stay on file but off the history
      .orderBy('record.vaccinationDate', 'DESC')
      .addOrderBy('record.createdAt', 'DESC');
    if (query.limit) qb.limit(Number(query.limit));

    return qb.getMany();
  }

  async findRecord(
    flockId: string,
    farmId: string,
    recordId: string,
  ): Promise<VaccinationRecord> {
    await this.flockService.getFlock(flockId, farmId);
    return this.getRecordOrThrow(flockId, recordId);
  }

  async updateRecord(
    flockId: string,
    farmId: string,
    recordId: string,
    actor: VaccinationActor,
    dto: UpdateVaccinationRecordDto,
  ): Promise<VaccinationRecord> {
    const flock = await this.flockService.getFlock(flockId, farmId);
    const record = await this.getRecordOrThrow(flockId, recordId);

    if (record.voidedAt) {
      throw new ConflictException(
        'A voided vaccination record cannot be edited',
      );
    }
    if (!canEditRecord(record, actor)) {
      throw new ForbiddenException(
        'You can only edit vaccination records you entered',
      );
    }

    const currentDay = toDayString(record.vaccinationDate);
    const vaccinationDay = dto.vaccinationDate ?? currentDay;
    if (dto.vaccinationDate !== undefined) assertVaccinationDay(vaccinationDay);

    const expiryDay =
      dto.expiryDate !== undefined
        ? dto.expiryDate
        : record.expiryDate
          ? toDayString(record.expiryDate)
          : null;
    if (dto.vaccinationDate !== undefined || dto.expiryDate !== undefined) {
      assertExpiryDay(vaccinationDay, expiryDay);
    }

    if (dto.birdsVaccinated !== undefined) {
      this.validateBirdsVaccinated(flock, dto.birdsVaccinated);
    }

    const vaccineName = dto.vaccineName?.trim() ?? record.vaccineName;
    const targetDisease =
      dto.targetDisease !== undefined
        ? dto.targetDisease?.trim() || null
        : record.targetDisease;
    const birds = dto.birdsVaccinated ?? record.birdsVaccinated;

    const relinking =
      dto.scheduleId !== undefined && dto.scheduleId !== record.scheduleId;
    const targetScheduleId =
      dto.scheduleId !== undefined ? dto.scheduleId : record.scheduleId;

    // Re-check the schedule fit whenever something it depends on changes —
    // not only when the link changes (that gap let a record be edited into a
    // different vaccine, or past the coverage cap, while still "linked").
    const identityChanging =
      relinking ||
      dto.vaccineName !== undefined ||
      dto.targetDisease !== undefined;
    const coverageChanging = relinking || dto.birdsVaccinated !== undefined;

    await this.dataSource.transaction(async (manager) => {
      // Lock in a stable order so two relinks can't deadlock each other.
      const ids = [...new Set([record.scheduleId, targetScheduleId])]
        .filter((id): id is string => !!id)
        .sort();
      const locked = new Map<string, VaccinationSchedule>();
      for (const id of ids) {
        const s = await this.lockSchedule(manager, id);
        if (s) locked.set(id, s);
      }

      const oldSchedule = record.scheduleId
        ? locked.get(record.scheduleId)
        : undefined;
      const newSchedule = targetScheduleId
        ? locked.get(targetScheduleId)
        : undefined;
      if (
        targetScheduleId &&
        (!newSchedule || newSchedule.flockId !== flockId)
      ) {
        throw new NotFoundException(
          `Vaccination schedule ${targetScheduleId} not found`,
        );
      }

      if (newSchedule) {
        if (relinking) {
          this.validateScheduleCanReceiveVaccinations(
            newSchedule,
            vaccinationDay,
          );
          this.reopenIfMissed(newSchedule);
        }
        if (identityChanging) {
          this.validateRecordMatchesSchedule(
            newSchedule,
            vaccineName,
            targetDisease,
          );
        }
        if (coverageChanging) {
          const others = await this.sumVaccinated(
            manager,
            newSchedule.id,
            record.id,
          );
          this.validateCoverageLimit(
            others,
            birds,
            effectiveTarget(newSchedule.targetBirds, flock.currentCount),
          );
        }
      }

      record.scheduleId = targetScheduleId ?? null;
      record.vaccineName = vaccineName;
      record.targetDisease = targetDisease;
      record.vaccinationDate = vaccinationDay;
      record.birdsVaccinated = birds;
      record.expiryDate = expiryDay;
      if (dto.dose !== undefined) record.dose = dto.dose.trim() || null;
      if (dto.route !== undefined) record.route = dto.route;
      if (dto.batchNumber !== undefined)
        record.batchNumber = dto.batchNumber?.trim() || null;
      if (dto.administeredBy !== undefined) {
        record.administeredBy = dto.administeredBy?.trim() || null;
      }
      if (dto.notes !== undefined) record.notes = dto.notes?.trim() || null;

      await manager.getRepository(VaccinationRecord).save(record);

      if (oldSchedule && oldSchedule.id !== newSchedule?.id) {
        await this.recalculateScheduleCoverage(
          manager,
          oldSchedule,
          flock.currentCount,
        );
      }
      if (newSchedule) {
        await this.recalculateScheduleCoverage(
          manager,
          newSchedule,
          flock.currentCount,
        );
      }
    });

    return this.getRecordOrThrow(flockId, recordId);
  }

  /**
   * "Delete" VOIDS the record: it leaves the flock's history and the
   * coverage numbers, but stays on file with who removed it and why. A
   * vaccination history that can be erased is not a history.
   */
  async deleteRecord(
    flockId: string,
    farmId: string,
    recordId: string,
    actor: VaccinationActor,
    reason?: string,
  ): Promise<void> {
    if (!canVoidRecord(actor)) {
      throw new ForbiddenException(
        'Only owners and managers can remove vaccination records',
      );
    }
    const voidReason = reason?.trim() || 'Removed by user';
    if (voidReason.length > 300) {
      throw new BadRequestException('reason must be at most 300 characters');
    }

    const flock = await this.flockService.getFlock(flockId, farmId);
    const existing = await this.getRecordOrThrow(flockId, recordId);

    await this.dataSource.transaction(async (manager) => {
      const schedule = existing.scheduleId
        ? await this.lockSchedule(manager, existing.scheduleId)
        : null;

      const repo = manager.getRepository(VaccinationRecord);
      const record = await repo.findOne({ where: { id: recordId, flockId } });
      if (!record)
        throw new NotFoundException(`Vaccination record ${recordId} not found`);
      if (record.voidedAt) {
        throw new ConflictException(
          'This vaccination record has already been removed',
        );
      }

      record.voidedAt = new Date();
      record.voidedById = actor.id;
      record.voidReason = voidReason;
      await repo.save(record);

      if (schedule) {
        await this.recalculateScheduleCoverage(
          manager,
          schedule,
          flock.currentCount,
        );
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SCHEDULES — what is planned
  // ═══════════════════════════════════════════════════════════════════════

  async createSchedule(
    flockId: string,
    farmId: string,
    actor: VaccinationActor,
    dto: CreateVaccinationScheduleDto,
  ): Promise<VaccinationSchedule> {
    this.assertCanManageSchedules(actor);

    const flock = await this.flockService.getFlock(flockId, farmId);
    this.assertFlockCanReceiveVaccinations(flock);
    assertScheduledDay(dto.scheduledDate);

    if (flock.currentCount <= 0) {
      throw new BadRequestException(
        'Cannot schedule a vaccination for a flock with no birds',
      );
    }

    try {
      return await this.scheduleRepository.save(
        this.scheduleRepository.create({
          flockId,
          vaccineName: dto.vaccineName.trim(),
          vaccineKey: normalizeVaccineName(dto.vaccineName),
          targetDisease: dto.targetDisease?.trim() || null,
          scheduledDate: dto.scheduledDate,
          recommendedAgeWeeks: dto.recommendedAgeWeeks ?? null,
          status: VaccinationStatus.PENDING,
          targetBirds: flock.currentCount,
          vaccinatedBirds: 0,
          notes: dto.notes?.trim() || null,
          createdById: actor.id,
          autoCreated: false,
        }),
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          `${dto.vaccineName.trim()} is already scheduled for this flock on ${dto.scheduledDate}`,
        );
      }
      throw error;
    }
  }

  async findSchedules(
    flockId: string,
    farmId: string,
    query: ScheduleListQueryDto = {},
  ): Promise<VaccinationSchedule[]> {
    await this.flockService.getFlock(flockId, farmId);

    const qb = this.scheduleRepository
      .createQueryBuilder('schedule')
      .leftJoinAndSelect(
        'schedule.vaccinationRecords',
        'record',
        'record.voidedAt IS NULL',
      )
      .where('schedule.flockId = :flockId', { flockId })
      .orderBy('schedule.scheduledDate', 'ASC');
    if (query.status)
      qb.andWhere('schedule.status = :status', { status: query.status });
    // take(), not limit(): this query joins the one-to-many records relation,
    // and limit() would count joined ROWS, cutting a schedule's records short.
    if (query.limit) qb.take(Number(query.limit));

    return qb.getMany();
  }

  async findSchedule(
    flockId: string,
    farmId: string,
    scheduleId: string,
  ): Promise<VaccinationSchedule> {
    await this.flockService.getFlock(flockId, farmId);

    const schedule = await this.scheduleRepository
      .createQueryBuilder('schedule')
      .leftJoinAndSelect(
        'schedule.vaccinationRecords',
        'record',
        'record.voidedAt IS NULL',
      )
      .where('schedule.id = :scheduleId AND schedule.flockId = :flockId', {
        scheduleId,
        flockId,
      })
      .getOne();
    if (!schedule) {
      throw new NotFoundException(
        `Vaccination schedule ${scheduleId} not found`,
      );
    }
    return schedule;
  }

  async updateSchedule(
    flockId: string,
    farmId: string,
    scheduleId: string,
    actor: VaccinationActor,
    dto: UpdateVaccinationScheduleDto,
  ): Promise<VaccinationSchedule> {
    this.assertCanManageSchedules(actor);
    await this.flockService.getFlock(flockId, farmId);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const schedule = await this.lockOwnedSchedule(
          manager,
          scheduleId,
          flockId,
        );

        if (schedule.status !== VaccinationStatus.PENDING) {
          throw new ConflictException(
            schedule.status === VaccinationStatus.MISSED
              ? 'A missed schedule cannot be edited — reschedule it instead'
              : `A ${schedule.status} schedule cannot be edited`,
          );
        }

        if (dto.scheduledDate !== undefined) {
          assertScheduledDay(dto.scheduledDate);
          schedule.scheduledDate = dto.scheduledDate;
        }
        if (dto.vaccineName !== undefined) {
          const newKey = normalizeVaccineName(dto.vaccineName);
          if (newKey !== schedule.vaccineKey) {
            // Records already logged against this schedule must keep matching it.
            const linked = await this.sumVaccinated(manager, schedule.id);
            if (linked > 0) {
              throw new ConflictException(
                'Vaccinations are already recorded against this schedule, so its vaccine cannot be changed',
              );
            }
          }
          schedule.vaccineName = dto.vaccineName.trim();
          schedule.vaccineKey = newKey;
        }
        if (dto.targetDisease !== undefined) {
          schedule.targetDisease = dto.targetDisease.trim() || null;
        }
        if (dto.recommendedAgeWeeks !== undefined) {
          schedule.recommendedAgeWeeks = dto.recommendedAgeWeeks;
        }
        if (dto.notes !== undefined) schedule.notes = dto.notes.trim() || null;

        return manager.getRepository(VaccinationSchedule).save(schedule);
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'That vaccine is already scheduled for this flock on that date',
        );
      }
      throw error;
    }
  }

  /**
   * Gives a MISSED (or still-pending) schedule a new date. A missed schedule
   * returns to PENDING with a fresh grace period; its missedAt stays on file,
   * so compliance can still tell it was once missed.
   */
  async rescheduleSchedule(
    flockId: string,
    farmId: string,
    scheduleId: string,
    actor: VaccinationActor,
    dto: RescheduleVaccinationScheduleDto,
  ): Promise<VaccinationSchedule> {
    this.assertCanManageSchedules(actor);
    const flock = await this.flockService.getFlock(flockId, farmId);
    this.assertFlockCanReceiveVaccinations(flock);
    assertScheduledDay(dto.scheduledDate);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const schedule = await this.lockOwnedSchedule(
          manager,
          scheduleId,
          flockId,
        );

        if (
          schedule.status !== VaccinationStatus.PENDING &&
          schedule.status !== VaccinationStatus.MISSED
        ) {
          throw new ConflictException(
            `A ${schedule.status} schedule cannot be rescheduled`,
          );
        }

        const from = toDayString(schedule.scheduledDate);
        const note = `Rescheduled from ${from} to ${dto.scheduledDate}${
          dto.reason?.trim() ? `: ${dto.reason.trim()}` : ''
        }`;
        schedule.notes = [schedule.notes, note].filter(Boolean).join('\n');
        schedule.scheduledDate = dto.scheduledDate;
        this.reopenIfMissed(schedule);

        await this.recalculateScheduleCoverage(
          manager,
          schedule,
          flock.currentCount,
        );
        return schedule;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'That vaccine is already scheduled for this flock on that date',
        );
      }
      throw error;
    }
  }

  async markScheduleMissed(
    flockId: string,
    farmId: string,
    scheduleId: string,
    actor: VaccinationActor,
  ): Promise<VaccinationSchedule> {
    this.assertCanManageSchedules(actor);
    await this.flockService.getFlock(flockId, farmId);

    return this.dataSource.transaction(async (manager) => {
      const schedule = await this.lockOwnedSchedule(
        manager,
        scheduleId,
        flockId,
      );

      if (schedule.status !== VaccinationStatus.PENDING) {
        throw new ConflictException(
          `Only pending schedules can be marked missed (this one is ${schedule.status})`,
        );
      }
      // Compared as calendar days on the FARM's calendar. (The old guard
      // compared a date string to a Date object, which is always false.)
      if (toDayString(schedule.scheduledDate) >= todayInFarmTimezone()) {
        throw new BadRequestException(
          'A vaccination cannot be marked missed until its scheduled day has passed',
        );
      }

      schedule.status = VaccinationStatus.MISSED;
      schedule.missedAt = new Date();
      schedule.missedById = actor.id;
      return manager.getRepository(VaccinationSchedule).save(schedule);
    });
  }

  async cancelSchedule(
    flockId: string,
    farmId: string,
    scheduleId: string,
    actor: VaccinationActor,
    dto: CancelVaccinationScheduleDto = {},
  ): Promise<VaccinationSchedule> {
    this.assertCanManageSchedules(actor);
    await this.flockService.getFlock(flockId, farmId);

    return this.dataSource.transaction(async (manager) => {
      const schedule = await this.lockOwnedSchedule(
        manager,
        scheduleId,
        flockId,
      );

      if (
        schedule.status !== VaccinationStatus.PENDING &&
        schedule.status !== VaccinationStatus.MISSED
      ) {
        throw new ConflictException(
          `A ${schedule.status} schedule cannot be cancelled`,
        );
      }

      schedule.status = VaccinationStatus.CANCELLED;
      schedule.cancelledAt = new Date();
      schedule.cancelledById = actor.id;
      schedule.cancelReason = dto.reason?.trim() || null;
      return manager.getRepository(VaccinationSchedule).save(schedule);
    });
  }

  /** Due today or within the next `days` days. */
  async getUpcomingSchedules(
    flockId: string,
    farmId: string,
    days = 7,
  ): Promise<VaccinationSchedule[]> {
    await this.flockService.getFlock(flockId, farmId);

    const today = todayInFarmTimezone();
    return this.scheduleRepository
      .createQueryBuilder('schedule')
      .where('schedule.flockId = :flockId', { flockId })
      .andWhere('schedule.status = :status', {
        status: VaccinationStatus.PENDING,
      })
      .andWhere('schedule.scheduledDate BETWEEN :today AND :end', {
        today,
        end: addDays(today, days),
      })
      .orderBy('schedule.scheduledDate', 'ASC')
      .getMany();
  }

  /** PENDING and before today on the farm's calendar. */
  async getOverdueSchedules(
    flockId: string,
    farmId: string,
  ): Promise<VaccinationSchedule[]> {
    await this.flockService.getFlock(flockId, farmId);

    return this.scheduleRepository
      .createQueryBuilder('schedule')
      .where('schedule.flockId = :flockId', { flockId })
      .andWhere('schedule.status = :status', {
        status: VaccinationStatus.PENDING,
      })
      .andWhere('schedule.scheduledDate < :today', {
        today: todayInFarmTimezone(),
      })
      .orderBy('schedule.scheduledDate', 'ASC')
      .getMany();
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SWEEPS — called by a scheduler (see README: no caller exists in this module)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * 1. Cancels PENDING schedules of CLOSED flocks (nobody will vaccinate a
   *    flock that no longer exists; leaving them pending meant false
   *    reminders, then false "missed").
   * 2. Marks PENDING schedules MISSED once their grace period has passed.
   */
  async processScheduledVaccinations(): Promise<{
    checked: number;
    autoMissed: number;
    failed: number;
    cancelledForClosedFlocks: number;
  }> {
    const today = todayInFarmTimezone();
    const graceDay = graceDeadlineDay(today);
    const graceInstant = new Date(
      Date.now() - MISSED_GRACE_PERIOD_DAYS * 86_400_000,
    );
    const cache = newRecipientCache();

    const cancelledForClosedFlocks =
      await this.cancelPendingSchedulesOfClosedFlocks();

    let checked = 0;
    let autoMissed = 0;
    let failed = 0;
    let lastId: string | null = null;

    for (;;) {
      const qb = this.scheduleRepository
        .createQueryBuilder('schedule')
        .innerJoin('schedule.flock', 'flock')
        .where('schedule.status = :status', {
          status: VaccinationStatus.PENDING,
        })
        .andWhere('schedule.scheduledDate <= :graceDay', { graceDay })
        .andWhere(
          '(schedule.reopenedAt IS NULL OR schedule.reopenedAt <= :graceInstant)',
          {
            graceInstant,
          },
        )
        .andWhere('flock.status != :closed', { closed: FlockStatus.CLOSED })
        .orderBy('schedule.id', 'ASC')
        .limit(this.SCHEDULER_BATCH_SIZE);
      if (lastId) qb.andWhere('schedule.id > :lastId', { lastId });

      const batch = await qb.getMany();
      if (batch.length === 0) break;

      for (const candidate of batch) {
        checked += 1;
        try {
          const missed = await this.markScheduleMissedIfStillEligible(
            candidate.id,
            graceDay,
          );
          if (missed) {
            autoMissed += 1;
            try {
              await this.notifyScheduleMissed(missed, cache);
            } catch (error) {
              this.logSweepError('missed-notification', candidate.id, error);
            }
          }
        } catch (error) {
          failed += 1;
          this.logSweepError('auto-miss', candidate.id, error);
        }
      }

      lastId = batch[batch.length - 1].id;
      if (batch.length < this.SCHEDULER_BATCH_SIZE) break;
    }

    return { checked, autoMissed, failed, cancelledForClosedFlocks };
  }

  /** Public so a flock-closure hook can call it directly as well. */
  async cancelPendingSchedulesOfClosedFlocks(): Promise<number> {
    const closedFlocksSubQuery = this.scheduleRepository
      .createQueryBuilder()
      .subQuery()
      .select('f.id')
      .from(Flock, 'f')
      .where('f.status = :closed')
      .getQuery();

    const result = await this.scheduleRepository
      .createQueryBuilder()
      .update(VaccinationSchedule)
      .set({
        status: VaccinationStatus.CANCELLED,
        cancelledAt: new Date(),
        cancelledById: null,
        cancelReason: 'Flock closed',
      })
      .where('status = :pending', {
        pending: VaccinationStatus.PENDING,
      })
      .andWhere(`"flockId" IN ${closedFlocksSubQuery}`)
      .setParameter('closed', FlockStatus.CLOSED)
      .execute();

    return result.affected ?? 0;
  }

  private async markScheduleMissedIfStillEligible(
    scheduleId: string,
    graceDay: string,
  ): Promise<VaccinationSchedule | null> {
    return this.dataSource.transaction(async (manager) => {
      const schedule = await this.lockSchedule(manager, scheduleId);
      if (!schedule || schedule.status !== VaccinationStatus.PENDING)
        return null;

      // Re-checked UNDER THE LOCK: it may have been rescheduled, reopened or
      // completed between the batch query and now.
      const reopenedDay = schedule.reopenedAt
        ? dayInFarmTimezone(schedule.reopenedAt)
        : null;
      if (
        !isGraceExpired(
          toDayString(schedule.scheduledDate),
          reopenedDay,
          graceDay,
        )
      ) {
        return null;
      }

      schedule.status = VaccinationStatus.MISSED;
      schedule.missedAt = new Date();
      schedule.missedById = null; // the sweep
      return manager.getRepository(VaccinationSchedule).save(schedule);
    });
  }

  /**
   * Reminds the farm owner about PENDING schedules that are due (today or
   * earlier) on flocks that are still open. Once per schedule.
   */
  async notifyDueSchedules(): Promise<{
    checked: number;
    notified: number;
    failed: number;
  }> {
    const today = todayInFarmTimezone();
    const cache = newRecipientCache();
    let checked = 0;
    let notified = 0;
    let failed = 0;
    let lastId: string | null = null;

    for (;;) {
      const qb = this.scheduleRepository
        .createQueryBuilder('schedule')
        .innerJoin('schedule.flock', 'flock')
        .where('schedule.status = :status', {
          status: VaccinationStatus.PENDING,
        })
        .andWhere('schedule.scheduledDate <= :today', { today })
        .andWhere('flock.status != :closed', { closed: FlockStatus.CLOSED })
        .orderBy('schedule.id', 'ASC')
        .limit(this.SCHEDULER_BATCH_SIZE);
      if (lastId) qb.andWhere('schedule.id > :lastId', { lastId });

      const batch = await qb.getMany();
      if (batch.length === 0) break;

      for (const schedule of batch) {
        checked += 1;
        try {
          if (await this.notifyScheduleDue(schedule, cache)) notified += 1;
        } catch (error) {
          failed += 1;
          this.logSweepError('due-reminder', schedule.id, error);
        }
      }

      lastId = batch[batch.length - 1].id;
      if (batch.length < this.SCHEDULER_BATCH_SIZE) break;
    }

    return { checked, notified, failed };
  }

  private async notifyScheduleMissed(
    schedule: VaccinationSchedule,
    cache: RecipientCache,
  ): Promise<void> {
    const recipient = await this.resolveNotificationRecipient(
      schedule.flockId,
      cache,
    );
    if (!recipient) return;

    await this.notificationService.send(recipient.userId, {
      farmId: recipient.farmId,
      title: 'Vaccination missed',
      body: `${schedule.vaccineName} vaccination was not completed and is now marked missed.`,
      channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
      priority: NotificationPriority.HIGH,
      category: VaccinationNotificationType.MISSED,
      data: { scheduleId: schedule.id, flockId: schedule.flockId },
      reference: { id: schedule.id, type: VACCINATION_SCHEDULE_REFERENCE_TYPE },
    });
  }

  private async notifyScheduleDue(
    schedule: VaccinationSchedule,
    cache: RecipientCache,
  ): Promise<boolean> {
    const recipient = await this.resolveNotificationRecipient(
      schedule.flockId,
      cache,
    );
    if (!recipient) return false;

    const alreadyNotified = await this.notificationService.hasBeenNotified(
      VaccinationNotificationType.DUE,
      schedule.id,
      recipient.userId,
    );
    if (alreadyNotified) return false;

    await this.notificationService.send(recipient.userId, {
      farmId: recipient.farmId,
      title: 'Vaccination due',
      body: `${schedule.vaccineName} vaccination is due.`,
      channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
      priority: NotificationPriority.HIGH,
      category: VaccinationNotificationType.DUE,
      data: { scheduleId: schedule.id, flockId: schedule.flockId },
      reference: { id: schedule.id, type: VACCINATION_SCHEDULE_REFERENCE_TYPE },
    });
    return true;
  }

  /**
   * Resolves a flock to the farm + owner a notification should go to.
   * Currently the OWNER only — routing to managers and the people who
   * actually vaccinate is a planned next step (see README).
   *
   * getMembers(farmId, requestingUserId) only uses the second argument for a
   * debug log line, which is what makes it safe from a system job; 'system'
   * is a placeholder for that line, not a real user id.
   */
  // private async resolveNotificationRecipient(
  //   flockId: string,
  //   cache: RecipientCache,
  // ): Promise<NotificationRecipient | null> {
  //   if (cache.byFlock.has(flockId)) return cache.byFlock.get(flockId) ?? null;

  //   const flock = await this.flockService.getFlock(flockId);
  //   const farmId = flock.house.farmId;

  //   if (!cache.ownerByFarm.has(farmId)) {
  //     const members = await this.farmMembersService.getMembers(
  //       farmId,
  //       'system',
  //     );
  //     const owner = members.find((m) => m.role === FarmMemberRole.OWNER);
  //     if (!owner) {
  //       this.logger.warn(
  //         `No active owner found for farm ${farmId} — skipping vaccination notifications.`,
  //       );
  //     }
  //     cache.ownerByFarm.set(
  //       farmId,
  //       owner
  //         ? {
  //             userId: owner.userId,
  //             farmId,
  //             phoneNumber: owner.user?.phoneNumber ?? null,
  //           }
  //         : null,
  //     );
  //   }

  //   const recipient = cache.ownerByFarm.get(farmId) ?? null;
  //   cache.byFlock.set(flockId, recipient);
  //   return recipient;
  // }

  private async resolveNotificationRecipient(
  flockId: string,
  cache: RecipientCache,
): Promise<NotificationRecipient | null> {
  if (cache.byFlock.has(flockId)) {
    return cache.byFlock.get(flockId) ?? null;
  }

  const flock = await this.flockService.getFlock(flockId);
  const farmId = flock.house.farmId;

  if (!cache.ownerByFarm.has(farmId)) {
    const members =
      await this.farmMembersService.findActiveMembersForNotification(
        farmId,
      );

    const owner = members.find(
      (member) => member.role === FarmMemberRole.OWNER,
    );

    if (!owner) {
      this.logger.warn(
        `No active owner found for farm ${farmId} — skipping vaccination notifications.`,
      );
    }

    cache.ownerByFarm.set(
      farmId,
      owner
        ? {
            userId: owner.userId,
            farmId,
            phoneNumber: owner.user?.phoneNumber ?? null,
          }
        : null,
    );
  }

  const recipient = cache.ownerByFarm.get(farmId) ?? null;
  cache.byFlock.set(flockId, recipient);

  return recipient;
}

  /**
   * Defensive backstop: re-derives status and coverage of every PENDING or
   * COMPLETED schedule on an OPEN flock from its actual (non-voided) records,
   * using the same recalculation as every request-time mutation. Corrects
   * and counts any drift. Paginated by id (not offset) so rows flipping
   * mid-sweep can't be skipped or revisited.
   */
  async reconcileScheduleCoverage(): Promise<{
    checked: number;
    corrected: number;
    failed: number;
  }> {
    let checked = 0;
    let corrected = 0;
    let failed = 0;
    let lastId: string | null = null;

    for (;;) {
      const qb = this.scheduleRepository
        .createQueryBuilder('schedule')
        .innerJoinAndSelect('schedule.flock', 'flock')
        .where('schedule.status IN (:...statuses)', {
          statuses: [VaccinationStatus.PENDING, VaccinationStatus.COMPLETED],
        })
        .andWhere('flock.status != :closed', { closed: FlockStatus.CLOSED })
        .orderBy('schedule.id', 'ASC')
        .limit(this.SCHEDULER_BATCH_SIZE);
      if (lastId) qb.andWhere('schedule.id > :lastId', { lastId });

      const batch = await qb.getMany();
      if (batch.length === 0) break;

      for (const row of batch) {
        checked += 1;
        try {
          if (
            await this.reconcileSingleSchedule(row.id, row.flock.currentCount)
          ) {
            corrected += 1;
          }
        } catch (error) {
          failed += 1;
          this.logSweepError('reconcile', row.id, error);
        }
      }

      lastId = batch[batch.length - 1].id;
      if (batch.length < this.SCHEDULER_BATCH_SIZE) break;
    }

    return { checked, corrected, failed };
  }

  private async reconcileSingleSchedule(
    scheduleId: string,
    currentCount: number,
  ): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const schedule = await this.lockSchedule(manager, scheduleId);
      if (
        !schedule ||
        (schedule.status !== VaccinationStatus.PENDING &&
          schedule.status !== VaccinationStatus.COMPLETED)
      ) {
        return false;
      }
      return this.recalculateScheduleCoverage(manager, schedule, currentCount);
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // INTERNAL — locking, coverage, validation
  // ═══════════════════════════════════════════════════════════════════════

  private async getRecordOrThrow(
    flockId: string,
    recordId: string,
  ): Promise<VaccinationRecord> {
    const record = await this.recordRepository.findOne({
      where: { id: recordId, flockId },
      relations: { schedule: true },
    });
    if (!record) {
      throw new NotFoundException(`Vaccination record ${recordId} not found`);
    }
    return record;
  }

  /**
   * Row-locks a schedule so coverage and status changes serialize. A query
   * builder (not findOne with relations) because Postgres rejects
   * FOR UPDATE across an outer join.
   */
  private async lockSchedule(
    manager: EntityManager,
    scheduleId: string,
  ): Promise<VaccinationSchedule | null> {
    return manager
      .getRepository(VaccinationSchedule)
      .createQueryBuilder('schedule')
      .setLock('pessimistic_write')
      .where('schedule.id = :scheduleId', { scheduleId })
      .getOne();
  }

  private async lockOwnedSchedule(
    manager: EntityManager,
    scheduleId: string,
    flockId: string,
  ): Promise<VaccinationSchedule> {
    const schedule = await this.lockSchedule(manager, scheduleId);
    if (!schedule || schedule.flockId !== flockId) {
      throw new NotFoundException(
        `Vaccination schedule ${scheduleId} not found`,
      );
    }
    return schedule;
  }

  /** The records are the truth; voided ones never count. */
  private async sumVaccinated(
    manager: EntityManager,
    scheduleId: string,
    excludeRecordId?: string,
  ): Promise<number> {
    const qb = manager
      .getRepository(VaccinationRecord)
      .createQueryBuilder('record')
      .select('COALESCE(SUM(record.birdsVaccinated), 0)', 'total')
      .where('record.scheduleId = :scheduleId', { scheduleId })
      .andWhere('record.voidedAt IS NULL');
    if (excludeRecordId)
      qb.andWhere('record.id != :excludeRecordId', { excludeRecordId });

    const row = await qb.getRawOne<{ total: string }>();
    return Number(row?.total ?? 0);
  }

  /**
   * Re-derives vaccinatedBirds and status from the records, via the pure
   * resolveCoverage rule. Returns true when anything actually changed.
   */
  private async recalculateScheduleCoverage(
    manager: EntityManager,
    schedule: VaccinationSchedule,
    currentCount: number,
  ): Promise<boolean> {
    const total = await this.sumVaccinated(manager, schedule.id);
    const outcome = resolveCoverage({
      status: schedule.status,
      totalVaccinated: total,
      effectiveTarget: effectiveTarget(schedule.targetBirds, currentCount),
      wasMissed: schedule.missedAt !== null,
      completedLate: schedule.completedLate,
    });

    const changed =
      schedule.vaccinatedBirds !== total ||
      schedule.status !== outcome.status ||
      schedule.completedLate !== outcome.completedLate;

    schedule.vaccinatedBirds = total;
    schedule.status = outcome.status;
    schedule.completedLate = outcome.completedLate;
    // Saved even if only reopenIfMissed() changed it, so a caller can mutate
    // then recalc in one step.
    await manager.getRepository(VaccinationSchedule).save(schedule);
    return changed;
  }

  /** A late record, or a reschedule, brings a MISSED schedule back to PENDING with a fresh grace period. */
  private reopenIfMissed(schedule: VaccinationSchedule): void {
    if (schedule.status === VaccinationStatus.MISSED) {
      schedule.status = VaccinationStatus.PENDING;
      schedule.reopenedAt = new Date();
    }
  }

  /**
   * Picks the schedule a record should link to (pending ±7 days, else a
   * missed one within the late window), then locks it and re-checks, since it
   * may have changed while we waited.
   */
  private async findAndLockMatchingSchedule(
    manager: EntityManager,
    flockId: string,
    vaccineKey: string,
    vaccinationDay: string,
  ): Promise<VaccinationSchedule | null> {
    const candidates = await manager
      .getRepository(VaccinationSchedule)
      .createQueryBuilder('schedule')
      .where('schedule.flockId = :flockId', { flockId })
      .andWhere('schedule.vaccineKey = :vaccineKey', { vaccineKey })
      .andWhere('schedule.status IN (:...statuses)', {
        statuses: [VaccinationStatus.PENDING, VaccinationStatus.MISSED],
      })
      .andWhere('schedule.scheduledDate BETWEEN :from AND :to', {
        from: addDays(vaccinationDay, -LATE_COMPLETION_WINDOW_DAYS),
        to: addDays(vaccinationDay, AUTO_MATCH_WINDOW_DAYS),
      })
      .getMany();

    const asCandidate = (s: VaccinationSchedule) => ({
      id: s.id,
      status: s.status,
      scheduledDate: toDayString(s.scheduledDate),
      vaccineKey: s.vaccineKey,
    });

    const chosen = chooseMatchingSchedule(
      candidates.map(asCandidate),
      vaccineKey,
      vaccinationDay,
    );
    if (!chosen) return null;

    const locked = await this.lockSchedule(manager, chosen.id);
    if (!locked) return null;
    return chooseMatchingSchedule(
      [asCandidate(locked)],
      vaccineKey,
      vaccinationDay,
    )
      ? locked
      : null;
  }

  /**
   * A vaccination nobody planned still has to be recorded, so it gets a
   * schedule of its own (marked autoCreated). Race-safe: the insert is
   * ON CONFLICT DO NOTHING against the unique "one pending per vaccine per
   * day" index, then we lock whichever row won.
   */
  private async createAutoSchedule(
    manager: EntityManager,
    flock: Flock,
    actor: VaccinationActor,
    dto: CreateVaccinationRecordDto,
    vaccineKey: string,
    vaccinationDay: string,
  ): Promise<VaccinationSchedule> {
    await manager
      .createQueryBuilder()
      .insert()
      .into(VaccinationSchedule)
      .values({
        flockId: flock.id,
        vaccineName: dto.vaccineName.trim(),
        vaccineKey,
        targetDisease: dto.targetDisease?.trim() || null,
        scheduledDate: vaccinationDay,
        recommendedAgeWeeks: null,
        status: VaccinationStatus.PENDING,
        targetBirds: flock.currentCount,
        vaccinatedBirds: 0,
        notes: 'Auto-created from vaccination record',
        createdById: actor.id,
        autoCreated: true,
      })
      .orIgnore()
      .execute();

    const schedule = await manager
      .getRepository(VaccinationSchedule)
      .createQueryBuilder('schedule')
      .setLock('pessimistic_write')
      .where(
        'schedule.flockId = :flockId AND schedule.vaccineKey = :vaccineKey ' +
          'AND schedule.scheduledDate = :day AND schedule.status = :status',
        {
          flockId: flock.id,
          vaccineKey,
          day: vaccinationDay,
          status: VaccinationStatus.PENDING,
        },
      )
      .getOne();
    if (!schedule) {
      throw new ConflictException(
        'Could not create or find a schedule for this vaccination — please retry',
      );
    }
    return schedule;
  }

  /** A double-tap with no clientRequestId: an identical record seconds ago. */
  private async assertNotDuplicateRecord(
    flockId: string,
    vaccineKey: string,
    vaccinationDay: string,
    dto: CreateVaccinationRecordDto,
  ): Promise<void> {
    const since = new Date(Date.now() - DUPLICATE_RECORD_WINDOW_SECONDS * 1000);
    const duplicate = await this.recordRepository
      .createQueryBuilder('record')
      .where('record.flockId = :flockId', { flockId })
      .andWhere('record.voidedAt IS NULL')
      .andWhere('record.vaccinationDate = :vaccinationDay', { vaccinationDay })
      .andWhere('record.birdsVaccinated = :birds', {
        birds: dto.birdsVaccinated,
      })
      .andWhere('LOWER(TRIM(record.vaccineName)) = :vaccineKey', { vaccineKey })
      .andWhere("COALESCE(record.batchNumber, '') = :batch", {
        batch: dto.batchNumber?.trim() ?? '',
      })
      .andWhere('record.createdAt >= :since', { since })
      .getOne();

    if (duplicate) {
      throw new ConflictException(
        'An identical vaccination record was saved moments ago. ' +
          'If this is a different batch of birds, change the details and try again.',
      );
    }
  }

  private validateScheduleCanReceiveVaccinations(
    schedule: VaccinationSchedule,
    vaccinationDay: string,
  ): void {
    if (schedule.status === VaccinationStatus.COMPLETED) {
      throw new BadRequestException(
        `Vaccination schedule is already completed ` +
          `(${schedule.vaccinatedBirds}/${schedule.targetBirds} birds vaccinated)`,
      );
    }
    if (schedule.status === VaccinationStatus.CANCELLED) {
      throw new BadRequestException('Vaccination schedule has been cancelled');
    }
    if (schedule.status === VaccinationStatus.MISSED) {
      const scheduledDay = toDayString(schedule.scheduledDate);
      if (!canLinkToMissed(scheduledDay, vaccinationDay)) {
        throw new BadRequestException(
          `This vaccination was due on ${scheduledDay} and was marked missed. ` +
            `A vaccination more than ${LATE_COMPLETION_WINDOW_DAYS} days after its due date ` +
            `should be recorded against a rescheduled vaccination instead.`,
        );
      }
    }
  }

  private validateRecordMatchesSchedule(
    schedule: VaccinationSchedule,
    vaccineName: string,
    targetDisease: string | null,
  ): void {
    if (normalizeVaccineName(vaccineName) !== schedule.vaccineKey) {
      throw new BadRequestException(
        `Vaccine "${vaccineName}" does not match the scheduled vaccine "${schedule.vaccineName}"`,
      );
    }

    if (schedule.targetDisease && targetDisease) {
      if (
        normalizeText(targetDisease) !== normalizeText(schedule.targetDisease)
      ) {
        throw new BadRequestException(
          `Target disease "${targetDisease}" does not match the scheduled disease "${schedule.targetDisease}"`,
        );
      }
    }
  }

  private validateCoverageLimit(
    alreadyVaccinated: number,
    adding: number,
    target: number,
  ): void {
    if (alreadyVaccinated + adding > target) {
      throw new BadRequestException(
        `Vaccination would exceed the scheduled target of ${target} birds. ` +
          `Remaining coverage capacity: ${Math.max(0, target - alreadyVaccinated)} birds. ` +
          `You are attempting to vaccinate ${adding} birds.`,
      );
    }
  }

  /**
   * NOTE (known limitation, deferred): this compares against the flock's
   * CURRENT population, not its size on the vaccination day, so a correct
   * historical entry can be rejected after the flock has shrunk.
   */
  private validateBirdsVaccinated(flock: Flock, birdsVaccinated: number): void {
    if (birdsVaccinated > flock.currentCount) {
      throw new BadRequestException(
        `Cannot vaccinate ${birdsVaccinated} birds — the flock currently has ${flock.currentCount}`,
      );
    }
  }

  private assertFlockCanReceiveVaccinations(flock: Flock): void {
    if (flock.status === FlockStatus.CLOSED) {
      throw new BadRequestException(
        `Cannot record or schedule vaccinations for a closed flock ` +
          `(closed${flock.closureReason ? `: ${flock.closureReason}` : ''})`,
      );
    }
  }

  private assertCanManageSchedules(actor: VaccinationActor): void {
    if (!canManageSchedule(actor)) {
      throw new ForbiddenException(
        'Only owners and managers can plan, change or cancel vaccination schedules',
      );
    }
  }

  private logSweepError(what: string, id: string, error: unknown): void {
    this.logger.error(
      `Vaccination ${what} failed for schedule ${id}: ${
        error instanceof Error ? error.message : String(error)
      }`,
      error instanceof Error ? error.stack : undefined,
    );
  }
}
