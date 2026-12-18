import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Not, Repository } from 'typeorm';

import { FlockService } from '../../flock/flock.service';
import { FlockStatus } from '../../flock/enums';
import { FarmMembersService } from '../../farm-members/farm-members.service';
import { flockDisplayName } from '../../flock-records/utils/flock-label.util';

import { HealthIncident } from '../entities/health-incident.entity';
import { IncidentFlock } from '../entities/incident-flock.entity';
import { IncidentEvent } from '../entities/incident-event.entity';
import { IncidentTask } from '../entities/incident-task.entity';
import { TreatmentCourse } from '../entities/treatment-course.entity';
import { HealthObservation } from '../entities/health-observation.entity';
import {
  IncidentEventType,
  IncidentStatus,
  SuspectedCategory,
  TaskStatus,
  TreatmentStatus,
} from '../enums/health.enums';
import {
  canAddIncidentNote,
  canManageIncident,
  canOpenIncident,
  canUpdateTask,
  HealthActor,
  isManagerOrOwner,
} from '../health-permissions';
import {
  AddIncidentFlocksDto,
  AddIncidentNoteDto,
  CloseIncidentDto,
  CreateIncidentDto,
  CreateIncidentTaskDto,
  IncidentListQueryDto,
  RecordDiagnosisDto,
  ReopenIncidentDto,
  TransitionIncidentDto,
  UpdateIncidentTaskDto,
} from '../dtos/health-incident.dto';
import { assertTransitionAllowed } from '../rules/incident-transitions';
import { getFarmTimezone } from '../rules/health-rules.config';
import { addDays, daysBetween, todayInTimezone } from '../utils/dates';
import { FlockSignalReader } from './flock-signal-reader.service';
import {
  HealthAlertsService,
  isUniqueViolation,
} from './health-alerts.service';
import { HealthNotificationService } from './health-notification.service';
import { IncidentTimelineService } from './incident-timeline.service';

@Injectable()
export class HealthIncidentsService {
  constructor(
    @InjectRepository(HealthIncident)
    private readonly incidentRepo: Repository<HealthIncident>,
    @InjectRepository(IncidentFlock)
    private readonly incidentFlockRepo: Repository<IncidentFlock>,
    @InjectRepository(IncidentEvent)
    private readonly eventRepo: Repository<IncidentEvent>,
    @InjectRepository(IncidentTask)
    private readonly taskRepo: Repository<IncidentTask>,
    @InjectRepository(TreatmentCourse)
    private readonly treatmentRepo: Repository<TreatmentCourse>,
    @InjectRepository(HealthObservation)
    private readonly obsRepo: Repository<HealthObservation>,
    private readonly flockService: FlockService,
    private readonly farmMembers: FarmMembersService,
    private readonly alerts: HealthAlertsService,
    private readonly timeline: IncidentTimelineService,
    private readonly notifier: HealthNotificationService,
    private readonly reader: FlockSignalReader,
    private readonly dataSource: DataSource,
  ) {}

  // ═══════════════════════════════════════════════════════════════════════
  // CREATE
  // ═══════════════════════════════════════════════════════════════════════

  async create(farmId: string, actor: HealthActor, dto: CreateIncidentDto) {
    if (!canOpenIncident(actor)) throw new ForbiddenException();

    // Offline retries: same clientRequestId → same incident, no duplicate.
    if (dto.clientRequestId) {
      const prior = await this.incidentRepo.findOne({
        where: { farmId, clientRequestId: dto.clientRequestId },
      });
      if (prior) return this.get(farmId, prior.id);
    }

    // Scope: explicit flocks plus the alert's flock, all verified to
    // belong to THIS farm (getFlock throws Forbidden for another farm's).
    const flockIds = new Set(dto.flockIds ?? []);
    let alertFlockId: string | null = null;
    if (dto.fromAlertId) {
      const alert = await this.alerts.getAlertForConversion(
        farmId,
        dto.fromAlertId,
        actor,
      );
      alertFlockId = alert.flockId;
      flockIds.add(alert.flockId);
    }
    if (flockIds.size === 0) {
      throw new BadRequestException('Select at least one affected flock');
    }
    for (const id of flockIds) {
      const flock = await this.flockService.getFlock(id, farmId);
      if (flock.status === FlockStatus.CLOSED) {
        throw new ConflictException(
          'A closed flock cannot be part of a new incident',
        );
      }
    }

    let incidentId: string;
    try {
      incidentId = await this.dataSource.transaction(async (manager) => {
        const incident = await manager.getRepository(HealthIncident).save(
          manager.getRepository(HealthIncident).create({
            farmId,
            title: dto.title.trim(),
            description: dto.description?.trim() || null,
            status: IncidentStatus.SUSPECTED,
            severity: dto.severity,
            suspectedCategory:
              dto.suspectedCategory ?? SuspectedCategory.UNKNOWN,
            openedById: actor.id,
            originAlertId: dto.fromAlertId ?? null,
            clientRequestId: dto.clientRequestId ?? null,
          }),
        );

        await manager
          .getRepository(IncidentFlock)
          .insert(
            [...flockIds].map((flockId) => ({
              incidentId: incident.id,
              flockId,
            })),
          );

        await this.timeline.append(manager, {
          incidentId: incident.id,
          farmId,
          type: IncidentEventType.OPENED,
          message: dto.description?.trim() || null,
          data: { severity: dto.severity, flockIds: [...flockIds] },
          actor,
        });

        if (dto.fromAlertId) {
          const alert = await this.alerts.markConverted(
            manager,
            farmId,
            dto.fromAlertId,
            incident.id,
          );
          await this.timeline.append(manager, {
            incidentId: incident.id,
            farmId,
            type: IncidentEventType.ALERT_LINKED,
            message: alert.title,
            data: {
              alertId: alert.id,
              ruleKey: alert.ruleKey,
              severity: alert.severity,
              alertFlockId,
            },
            actor: null,
          });
        }
        return incident.id;
      });
    } catch (error) {
      // Lost a clientRequestId race with a concurrent retry.
      if (isUniqueViolation(error) && dto.clientRequestId) {
        const prior = await this.incidentRepo.findOne({
          where: { farmId, clientRequestId: dto.clientRequestId },
        });
        if (prior) return this.get(farmId, prior.id);
      }
      throw error;
    }

    const created = await this.incidentRepo.findOneByOrFail({ id: incidentId });
    await this.notifier.notifyIncidentOpened(created, actor.id);
    return this.get(farmId, incidentId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ
  // ═══════════════════════════════════════════════════════════════════════

  async list(farmId: string, q: IncidentListQueryDto) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 25));

    const qb = this.incidentRepo
      .createQueryBuilder('i')
      .leftJoinAndSelect('i.flocks', 'if')
      .leftJoinAndSelect('if.flock', 'f')
      .leftJoinAndSelect('f.house', 'h')
      .where('i.farmId = :farmId', { farmId });

    if (q.status) qb.andWhere('i.status = :status', { status: q.status });
    if (q.statuses?.length) {
      qb.andWhere('i.status IN (:...statuses)', { statuses: q.statuses });
    }
    if (q.severity)
      qb.andWhere('i.severity = :severity', { severity: q.severity });
    if (q.openOnly)
      qb.andWhere('i.status != :closed', { closed: IncidentStatus.CLOSED });
    if (q.flockId) {
      qb.andWhere(
        `i.id IN (SELECT x."incidentId" FROM incident_flocks x WHERE x."flockId" = :flockId)`,
        { flockId: q.flockId },
      );
    }

    qb.orderBy('i.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();
    return {
      data: rows.map((i) => this.toListItem(i)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async get(farmId: string, incidentId: string) {
    const incident = await this.loadFull(farmId, incidentId);
    const treatments = await this.treatmentRepo.find({
      where: { farmId, incidentId },
      order: { startDate: 'ASC' },
    });
    return {
      ...this.toListItem(incident),
      description: incident.description,
      originAlertId: incident.originAlertId,
      openedById: incident.openedById,
      diagnosis: incident.confirmedDiagnosis
        ? {
            name: incident.confirmedDiagnosis,
            sourceType: incident.diagnosisSourceType,
            sourceName: incident.diagnosisSourceName,
            recordedAt: incident.diagnosisRecordedAt,
          }
        : null,
      closedAt: incident.closedAt,
      closeOutcome: incident.closeOutcome,
      tasks: [...(incident.tasks ?? [])].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      ),
      treatments,
      timeline: [...(incident.events ?? [])].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      ),
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STATUS TRANSITIONS
  // ═══════════════════════════════════════════════════════════════════════

  async transition(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: TransitionIncidentDto,
  ) {
    this.assertManager(actor);
    const incident = await this.getScoped(farmId, incidentId);
    assertTransitionAllowed(incident.status, dto.to);

    await this.dataSource.transaction(async (manager) => {
      // The WHERE status = <what we read> is the concurrency guard.
      const result = await manager
        .getRepository(HealthIncident)
        .update(
          { id: incidentId, farmId, status: incident.status },
          { status: dto.to },
        );
      this.assertApplied(result.affected);

      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.STATUS_CHANGED,
        message: dto.note?.trim() || null,
        data: { from: incident.status, to: dto.to },
        actor,
      });
    });
    return this.get(farmId, incidentId);
  }

  /**
   * The ONLY way to set a diagnosis, and it demands an accountable source.
   * AgroSense never infers or suggests one.
   */
  async recordDiagnosis(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: RecordDiagnosisDto,
  ) {
    this.assertManager(actor);
    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException(
        'A closed incident cannot take a diagnosis — reopen it first',
      );
    }
    if (incident.status === IncidentStatus.RULED_OUT) {
      throw new ConflictException(
        'This incident was ruled out — move it back to investigating first',
      );
    }

    const becomesConfirmed =
      incident.status === IncidentStatus.SUSPECTED ||
      incident.status === IncidentStatus.INVESTIGATING;
    const nextStatus = becomesConfirmed
      ? IncidentStatus.CONFIRMED
      : incident.status;

    await this.dataSource.transaction(async (manager) => {
      const result = await manager.getRepository(HealthIncident).update(
        { id: incidentId, farmId, status: incident.status },
        {
          confirmedDiagnosis: dto.diagnosis.trim(),
          diagnosisSourceType: dto.sourceType,
          diagnosisSourceName: dto.sourceName.trim(),
          diagnosisRecordedAt: new Date(),
          diagnosisRecordedById: actor.id,
          status: nextStatus,
        },
      );
      this.assertApplied(result.affected);

      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.DIAGNOSIS_RECORDED,
        message: dto.note?.trim() || null,
        data: {
          diagnosis: dto.diagnosis.trim(),
          sourceType: dto.sourceType,
          sourceName: dto.sourceName.trim(),
          previousDiagnosis: incident.confirmedDiagnosis,
          from: incident.status,
          to: nextStatus,
        },
        actor,
      });
    });
    return this.get(farmId, incidentId);
  }

  async close(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: CloseIncidentDto,
  ) {
    this.assertManager(actor);
    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException('This incident is already closed');
    }

    const [openTasks, activeTreatments] = await Promise.all([
      this.taskRepo.count({ where: { incidentId, status: TaskStatus.OPEN } }),
      this.treatmentRepo.count({
        where: { incidentId, status: TreatmentStatus.ACTIVE },
      }),
    ]);
    if (activeTreatments > 0) {
      throw new ConflictException(
        `${activeTreatments} treatment(s) are still active — complete or stop them before closing`,
      );
    }
    if (openTasks > 0 && !dto.cancelOpenTasks) {
      throw new ConflictException(
        `${openTasks} task(s) are still open — finish them, or close with cancelOpenTasks`,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      if (openTasks > 0) {
        await manager
          .getRepository(IncidentTask)
          .update(
            { incidentId, status: TaskStatus.OPEN },
            { status: TaskStatus.CANCELLED },
          );
      }
      const result = await manager.getRepository(HealthIncident).update(
        { id: incidentId, farmId, status: Not(IncidentStatus.CLOSED) },
        {
          status: IncidentStatus.CLOSED,
          closedAt: new Date(),
          closedById: actor.id,
          closeOutcome: dto.outcome.trim(),
        },
      );
      this.assertApplied(result.affected);

      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.CLOSED,
        message: dto.outcome.trim(),
        data: { cancelledTasks: openTasks, from: incident.status },
        actor,
      });
    });
    return this.get(farmId, incidentId);
  }

  async reopen(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: ReopenIncidentDto,
  ) {
    this.assertManager(actor);
    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status !== IncidentStatus.CLOSED) {
      throw new ConflictException('Only a closed incident can be reopened');
    }

    await this.dataSource.transaction(async (manager) => {
      const result = await manager.getRepository(HealthIncident).update(
        { id: incidentId, farmId, status: IncidentStatus.CLOSED },
        {
          status: IncidentStatus.INVESTIGATING,
          closedAt: null,
          closedById: null,
          closeOutcome: null,
        },
      );
      this.assertApplied(result.affected);

      // The old outcome survives in the timeline even though the column clears.
      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.REOPENED,
        message: dto.reason.trim(),
        data: {
          previousOutcome: incident.closeOutcome,
          previousClosedAt: incident.closedAt,
        },
        actor,
      });
    });
    return this.get(farmId, incidentId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // NOTES & SCOPE
  // ═══════════════════════════════════════════════════════════════════════

  async addNote(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: AddIncidentNoteDto,
  ): Promise<IncidentEvent> {
    if (!canAddIncidentNote(actor)) throw new ForbiddenException();
    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException(
        'This incident is closed — reopen it to add notes',
      );
    }

    try {
      return await this.dataSource.transaction((manager) =>
        this.timeline.append(manager, {
          incidentId,
          farmId,
          type: dto.vetContacted
            ? IncidentEventType.VET_CONTACTED
            : IncidentEventType.NOTE,
          message: dto.message.trim(),
          actor,
          clientRequestId: dto.clientRequestId ?? null,
        }),
      );
    } catch (error) {
      // Offline retry of the same note: hand back the original, no duplicate.
      if (isUniqueViolation(error) && dto.clientRequestId) {
        const prior = await this.eventRepo.findOne({
          where: { incidentId, clientRequestId: dto.clientRequestId },
        });
        if (prior) return prior;
      }
      throw error;
    }
  }

  async addFlocks(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: AddIncidentFlocksDto,
  ) {
    this.assertManager(actor);
    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException(
        'This incident is closed — reopen it to change its scope',
      );
    }

    for (const id of dto.flockIds) await this.flockService.getFlock(id, farmId);

    const existing = await this.incidentFlockRepo.find({
      where: { incidentId, flockId: In(dto.flockIds) },
    });
    const have = new Set(existing.map((e) => e.flockId));
    const toAdd = dto.flockIds.filter((id) => !have.has(id));
    if (toAdd.length === 0) return this.get(farmId, incidentId);

    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(IncidentFlock)
        .insert(toAdd.map((flockId) => ({ incidentId, flockId })));
      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.SCOPE_ADDED,
        message: `${toAdd.length} flock(s) added to this incident`,
        data: { flockIds: toAdd },
        actor,
      });
    });
    return this.get(farmId, incidentId);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // TASKS
  // ═══════════════════════════════════════════════════════════════════════

  async createTask(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    dto: CreateIncidentTaskDto,
  ): Promise<IncidentTask> {
    this.assertManager(actor);
    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException(
        'This incident is closed — reopen it to add tasks',
      );
    }
    if (dto.assignedToId) await this.assertFarmMember(farmId, dto.assignedToId);

    const task = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(IncidentTask);
      const saved = await repo.save(
        repo.create({
          incidentId,
          farmId,
          title: dto.title.trim(),
          description: dto.description?.trim() || null,
          assignedToId: dto.assignedToId ?? null,
          dueDate: dto.dueDate ? dto.dueDate.slice(0, 10) : null,
          status: TaskStatus.OPEN,
          createdById: actor.id,
        }),
      );
      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.TASK_CREATED,
        message: saved.title,
        data: {
          taskId: saved.id,
          assignedToId: saved.assignedToId,
          dueDate: saved.dueDate,
        },
        actor,
      });
      return saved;
    });

    if (task.assignedToId) {
      await this.notifier.notifyTaskAssigned(task, task.assignedToId, actor.id);
    }
    return task;
  }

  async updateTask(
    farmId: string,
    actor: HealthActor,
    incidentId: string,
    taskId: string,
    dto: UpdateIncidentTaskDto,
  ): Promise<IncidentTask> {
    const task = await this.taskRepo.findOne({
      where: { id: taskId, incidentId, farmId },
    });
    if (!task) throw new NotFoundException('Task not found');
    if (!canUpdateTask(task, actor)) {
      throw new ForbiddenException(
        'Only the assignee, a manager or an owner can update this task',
      );
    }
    // Assignees may only complete their task; reshaping it is a manager's call.
    const reshapes =
      dto.title !== undefined ||
      dto.assignedToId !== undefined ||
      dto.dueDate !== undefined;
    if (reshapes && !isManagerOrOwner(actor)) {
      throw new ForbiddenException(
        'Only managers and owners can change a task’s details',
      );
    }
    if (
      dto.status &&
      dto.status !== TaskStatus.DONE &&
      !isManagerOrOwner(actor)
    ) {
      throw new ForbiddenException(
        'Assignees can mark their task done; other changes need a manager',
      );
    }

    const incident = await this.getScoped(farmId, incidentId);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException(
        'This incident is closed — reopen it to change tasks',
      );
    }
    if (dto.assignedToId) await this.assertFarmMember(farmId, dto.assignedToId);

    const reassigned =
      dto.assignedToId !== undefined && dto.assignedToId !== task.assignedToId;
    const before = { status: task.status, assignedToId: task.assignedToId };

    if (dto.title !== undefined) task.title = dto.title.trim();
    if (dto.dueDate !== undefined) task.dueDate = dto.dueDate.slice(0, 10);
    if (dto.assignedToId !== undefined) task.assignedToId = dto.assignedToId;
    if (dto.status !== undefined && dto.status !== task.status) {
      task.status = dto.status;
      if (dto.status === TaskStatus.DONE) {
        task.completedAt = new Date();
        task.completedById = actor.id;
      } else {
        task.completedAt = null;
        task.completedById = null;
      }
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const s = await manager.getRepository(IncidentTask).save(task);
      await this.timeline.append(manager, {
        incidentId,
        farmId,
        type: IncidentEventType.TASK_UPDATED,
        message: s.title,
        data: {
          taskId: s.id,
          from: before,
          to: { status: s.status, assignedToId: s.assignedToId },
        },
        actor,
      });
      return s;
    });

    if (reassigned && saved.assignedToId) {
      await this.notifier.notifyTaskAssigned(
        saved,
        saved.assignedToId,
        actor.id,
      );
    }
    return saved;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // VET SUMMARY — the payload a future share link / PDF renders
  // ═══════════════════════════════════════════════════════════════════════

  async getSummary(farmId: string, incidentId: string) {
    const full = await this.get(farmId, incidentId);
    const today = todayInTimezone(getFarmTimezone());

    const flocks = await Promise.all(
      full.flocks.map(async (f) => {
        const snap = await this.reader.getFlockSnapshot(f.id);
        if (!snap) return { ...f, last14Days: [], symptomsLast7Days: [] };

        const points = await this.reader.getDailyPoints(snap, today, 14);
        const tags = await this.obsRepo
          .createQueryBuilder('o')
          .innerJoin('o.flockRecord', 'r')
          .where('o.farmId = :farmId AND o.flockId = :flockId', {
            farmId,
            flockId: f.id,
          })
          .andWhere('r.recordDate >= :from', { from: addDays(today, -7) })
          .select(['o.symptomTags'])
          .getMany();
        const freq = new Map<string, number>();
        for (const o of tags)
          for (const t of o.symptomTags) freq.set(t, (freq.get(t) ?? 0) + 1);

        return {
          ...f,
          currentCount: snap.currentCount,
          ageDays:
            snap.ageAtPlacementWeeks * 7 +
            daysBetween(snap.placementDate, today),
          last14Days: points.map((p) => ({
            date: p.date,
            mortality: p.mortality,
            sick: p.sick,
            feedKg: p.feedKg,
            waterLitres: p.waterLitres,
            eggs: p.eggs,
            unreviewed: p.unreviewed,
          })),
          symptomsLast7Days: [...freq.entries()].map(
            ([symptom, daysReported]) => ({
              symptom,
              daysReported,
            }),
          ),
        };
      }),
    );

    return {
      generatedAt: new Date().toISOString(),
      disclaimer:
        'Generated by AgroSense from data entered on the farm. It is a record of observations, not a diagnosis.',
      incident: {
        id: full.id,
        title: full.title,
        description: full.description,
        status: full.status,
        severity: full.severity,
        suspectedCategory: full.suspectedCategory,
        diagnosis: full.diagnosis,
        openedAt: full.createdAt,
      },
      flocks,
      treatments: full.treatments,
      timeline: full.timeline,
      // Seam: vaccination history belongs here once VaccinationService
      // exposes a per-flock read the health module may call.
      vaccinations: null,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // INTERNAL
  // ═══════════════════════════════════════════════════════════════════════

  private assertManager(actor: HealthActor): void {
    if (!canManageIncident(actor)) {
      throw new ForbiddenException('Only owners and managers can do this');
    }
  }

  private assertApplied(affected: number | null | undefined): void {
    if (!affected) {
      throw new ConflictException(
        'This incident was changed by someone else — reload and try again',
      );
    }
  }

  private async assertFarmMember(
    farmId: string,
    userId: string,
  ): Promise<void> {
    const members = await this.farmMembers.getMembers(farmId, 'system');
    if (!members.some((m) => m.userId === userId)) {
      throw new BadRequestException(
        'The assignee is not a member of this farm',
      );
    }
  }

  private async getScoped(
    farmId: string,
    incidentId: string,
  ): Promise<HealthIncident> {
    const incident = await this.incidentRepo.findOne({
      where: { id: incidentId, farmId },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  private async loadFull(
    farmId: string,
    incidentId: string,
  ): Promise<HealthIncident> {
    const incident = await this.incidentRepo.findOne({
      where: { id: incidentId, farmId },
      relations: {
        flocks: { flock: { house: true } },
        tasks: true,
        events: true,
      },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  private toListItem(i: HealthIncident) {
    return {
      id: i.id,
      title: i.title,
      status: i.status,
      severity: i.severity,
      suspectedCategory: i.suspectedCategory,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt,
      flocks: (i.flocks ?? []).map((x) => ({
        id: x.flockId,
        name: x.flock?.name ?? null,
        displayName: flockDisplayName(
          x.flock?.name,
          String(x.flock?.type ?? 'flock'),
        ),
        type: String(x.flock?.type ?? ''),
        house: x.flock?.house
          ? { id: x.flock.house.id, name: x.flock.house.name }
          : null,
      })),
    };
  }
}
