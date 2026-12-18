import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { FlockService } from '../../flock/flock.service';
import { FlockStatus } from '../../flock/enums';
import { flockDisplayName } from '../../flock-records/utils/flock-label.util';
import { HealthIncident } from '../entities/health-incident.entity';
import { IncidentFlock } from '../entities/incident-flock.entity';
import { TreatmentCourse } from '../entities/treatment-course.entity';
import {
  IncidentEventType,
  IncidentStatus,
  PROFESSIONAL_PRESCRIBERS,
  TreatmentStatus,
} from '../enums/health.enums';
import { canRecordTreatment, HealthActor } from '../health-permissions';
import {
  CompleteTreatmentDto,
  CreateTreatmentDto,
  StopTreatmentDto,
  TreatmentListQueryDto,
  UpdateTreatmentDto,
} from '../dtos/treatment.dto';
import {
  assertWithdrawalChangeAllowed,
  isInForce,
  resolveWithdrawal,
  WithdrawalState,
} from '../rules/treatment-withdrawal';
import { getFarmTimezone } from '../rules/health-rules.config';
import { todayInTimezone } from '../utils/dates';
import { IncidentTimelineService } from './incident-timeline.service';
import { TREATMENT_INVENTORY_PORT } from './treatment-inventory.port';
import type { TreatmentInventoryPort } from './treatment-inventory.port';

const day = (v?: string | null) => (v ? v.slice(0, 10) : null);

export interface FlockWithdrawalStatus {
  flockId: string;
  flockName: string;
  houseName: string | null;
  /** Latest egg withdrawal end still in force on the checked date, else null. */
  eggsBlockedUntil: string | null;
  meatBlockedUntil: string | null;
  /** True while any treatment on this flock has an unresolved withdrawal. */
  hasUnknownWithdrawal: boolean;
  treatments: {
    id: string;
    productName: string;
    eggWithdrawalEndsOn: string | null;
    meatWithdrawalEndsOn: string | null;
    withdrawalUnknown: boolean;
  }[];
}

@Injectable()
export class TreatmentsService {
  constructor(
    @InjectRepository(TreatmentCourse)
    private readonly treatmentRepo: Repository<TreatmentCourse>,
    @InjectRepository(HealthIncident)
    private readonly incidentRepo: Repository<HealthIncident>,
    @InjectRepository(IncidentFlock)
    private readonly incidentFlockRepo: Repository<IncidentFlock>,
    private readonly flockService: FlockService,
    private readonly timeline: IncidentTimelineService,
    private readonly dataSource: DataSource,
    @Inject(TREATMENT_INVENTORY_PORT)
    private readonly inventory: TreatmentInventoryPort,
  ) {}

  // ═══════════════════════════════════════════════════════════════════════
  // CREATE
  // ═══════════════════════════════════════════════════════════════════════

  async create(
    farmId: string,
    actor: HealthActor,
    dto: CreateTreatmentDto,
  ): Promise<TreatmentCourse> {
    this.assertCanRecord(actor);

    const flock = await this.flockService.getFlock(dto.flockId, farmId);
    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException('A closed flock cannot receive treatments');
    }

    const startDate = day(dto.startDate)!;
    const endDate = day(dto.endDate);
    if (endDate && endDate < startDate) {
      throw new BadRequestException('endDate cannot be before startDate');
    }

    const isProfessional = PROFESSIONAL_PRESCRIBERS.includes(
      dto.prescriberType,
    );
    const prescriberName = dto.prescriberName?.trim() || null;
    if (isProfessional && !prescriberName) {
      throw new BadRequestException(
        'Name the veterinarian or paraprofessional who prescribed this treatment',
      );
    }

    const withdrawal = resolveWithdrawal(
      null,
      {
        eggWithdrawalEndsOn: day(dto.eggWithdrawalEndsOn),
        meatWithdrawalEndsOn: day(dto.meatWithdrawalEndsOn),
        withdrawalUnknown: dto.withdrawalUnknown ?? false,
        noWithdrawalPeriod: dto.noWithdrawalPeriod ?? false,
        withdrawalSource: dto.withdrawalSource?.trim() || null,
      },
      startDate,
    );

    if (dto.incidentId) {
      await this.assertIncidentAcceptsFlock(
        farmId,
        dto.incidentId,
        dto.flockId,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(TreatmentCourse);
      const saved = await repo.save(
        repo.create({
          farmId,
          flockId: dto.flockId,
          incidentId: dto.incidentId ?? null,
          status: TreatmentStatus.ACTIVE,
          productName: dto.productName.trim(),
          activeIngredient: dto.activeIngredient?.trim() || null,
          dose: dto.dose?.trim() || null,
          route: dto.route,
          startDate,
          endDate,
          birdsTreated: dto.birdsTreated ?? null,
          prescriberType: dto.prescriberType,
          prescriberName,
          isVerified: isProfessional && !!prescriberName,
          ...withdrawal,
          withdrawalChanges: [],
          inventoryItemId: dto.inventoryItemId ?? null,
          quantityUsed: dto.quantityUsed ?? null,
          notes: dto.notes?.trim() || null,
          recordedById: actor.id,
        }),
      );

      await this.inventory.syncConsumption(saved, actor, manager);

      if (saved.incidentId) {
        await this.timeline.append(manager, {
          incidentId: saved.incidentId,
          farmId,
          type: IncidentEventType.TREATMENT_STARTED,
          message: `Treatment started: ${saved.productName}`,
          data: { treatmentId: saved.id, flockId: saved.flockId },
          actor,
        });
      }
      return saved;
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ
  // ═══════════════════════════════════════════════════════════════════════

  async list(farmId: string, q: TreatmentListQueryDto) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 25));

    const qb = this.treatmentRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.flock', 'f')
      .where('t.farmId = :farmId', { farmId });
    if (q.flockId) qb.andWhere('t.flockId = :flockId', { flockId: q.flockId });
    if (q.incidentId)
      qb.andWhere('t.incidentId = :incidentId', { incidentId: q.incidentId });
    if (q.status) qb.andWhere('t.status = :status', { status: q.status });

    qb.orderBy('t.startDate', 'DESC')
      .addOrderBy('t.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async get(farmId: string, id: string): Promise<TreatmentCourse> {
    const t = await this.treatmentRepo.findOne({
      where: { id, farmId },
      relations: { flock: true },
    });
    if (!t) throw new NotFoundException('Treatment not found');
    return t;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // UPDATE
  // ═══════════════════════════════════════════════════════════════════════

  async update(
    farmId: string,
    actor: HealthActor,
    id: string,
    dto: UpdateTreatmentDto,
  ): Promise<TreatmentCourse> {
    this.assertCanRecord(actor);

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(TreatmentCourse);
      const t = await repo.findOne({ where: { id, farmId } });
      if (!t) throw new NotFoundException('Treatment not found');

      const touchesWithdrawal =
        dto.eggWithdrawalEndsOn !== undefined ||
        dto.meatWithdrawalEndsOn !== undefined ||
        dto.withdrawalUnknown !== undefined ||
        dto.noWithdrawalPeriod !== undefined ||
        dto.withdrawalSource !== undefined;

      // Dose, dates and notes are only editable while the course is live.
      // Withdrawal can always be edited — it must be correctable after the fact.
      const touchesCourse =
        dto.dose !== undefined ||
        dto.endDate !== undefined ||
        dto.birdsTreated !== undefined ||
        dto.prescriberName !== undefined;
      if (touchesCourse && t.status !== TreatmentStatus.ACTIVE) {
        throw new ConflictException(
          `A ${t.status} treatment's course details can no longer be edited`,
        );
      }

      if (dto.dose !== undefined) t.dose = dto.dose.trim() || null;
      if (dto.birdsTreated !== undefined) t.birdsTreated = dto.birdsTreated;
      if (dto.notes !== undefined) t.notes = dto.notes.trim() || null;
      if (dto.endDate !== undefined) {
        const end = day(dto.endDate)!;
        if (end < t.startDate) {
          throw new BadRequestException('endDate cannot be before startDate');
        }
        t.endDate = end;
      }
      if (dto.prescriberName !== undefined) {
        t.prescriberName = dto.prescriberName.trim() || null;
        t.isVerified =
          PROFESSIONAL_PRESCRIBERS.includes(t.prescriberType) &&
          !!t.prescriberName;
      }

      if (touchesWithdrawal) {
        const before: WithdrawalState = {
          eggWithdrawalEndsOn: t.eggWithdrawalEndsOn,
          meatWithdrawalEndsOn: t.meatWithdrawalEndsOn,
          withdrawalUnknown: t.withdrawalUnknown,
          noWithdrawalPeriod: t.noWithdrawalPeriod,
          withdrawalSource: t.withdrawalSource,
        };
        const after = resolveWithdrawal(
          before,
          {
            eggWithdrawalEndsOn:
              dto.eggWithdrawalEndsOn !== undefined
                ? day(dto.eggWithdrawalEndsOn)
                : undefined,
            meatWithdrawalEndsOn:
              dto.meatWithdrawalEndsOn !== undefined
                ? day(dto.meatWithdrawalEndsOn)
                : undefined,
            withdrawalUnknown: dto.withdrawalUnknown,
            noWithdrawalPeriod: dto.noWithdrawalPeriod,
            withdrawalSource:
              dto.withdrawalSource !== undefined
                ? dto.withdrawalSource.trim() || null
                : undefined,
          },
          t.startDate,
        );

        const { shortened } = assertWithdrawalChangeAllowed(before, after, {
          isVerified: t.isVerified,
          note: dto.withdrawalChangeNote,
        });

        const changed =
          before.eggWithdrawalEndsOn !== after.eggWithdrawalEndsOn ||
          before.meatWithdrawalEndsOn !== after.meatWithdrawalEndsOn ||
          before.noWithdrawalPeriod !== after.noWithdrawalPeriod ||
          before.withdrawalUnknown !== after.withdrawalUnknown;
        if (changed) {
          t.withdrawalChanges = [
            ...(t.withdrawalChanges ?? []),
            {
              at: new Date().toISOString(),
              byId: actor.id,
              from: {
                egg: before.eggWithdrawalEndsOn,
                meat: before.meatWithdrawalEndsOn,
              },
              to: {
                egg: after.eggWithdrawalEndsOn,
                meat: after.meatWithdrawalEndsOn,
              },
              note:
                dto.withdrawalChangeNote?.trim() ||
                (shortened ? '' : 'extended or resolved'),
            },
          ];
        }
        Object.assign(t, after);
      }

      const saved = await repo.save(t);
      await this.inventory.syncConsumption(saved, actor, manager);
      return saved;
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STATUS
  // ═══════════════════════════════════════════════════════════════════════

  async complete(
    farmId: string,
    actor: HealthActor,
    id: string,
    dto: CompleteTreatmentDto,
  ): Promise<TreatmentCourse> {
    this.assertCanRecord(actor);
    const t = await this.get(farmId, id);
    const endDate =
      day(dto.endDate) ?? t.endDate ?? todayInTimezone(getFarmTimezone());
    if (endDate < t.startDate) {
      throw new BadRequestException('endDate cannot be before startDate');
    }
    return this.finish(t, actor, TreatmentStatus.COMPLETED, {
      endDate,
      outcome: dto.outcome?.trim() || null,
    });
  }

  async stop(
    farmId: string,
    actor: HealthActor,
    id: string,
    dto: StopTreatmentDto,
  ): Promise<TreatmentCourse> {
    this.assertCanRecord(actor);
    const t = await this.get(farmId, id);
    return this.finish(t, actor, TreatmentStatus.STOPPED, {
      endDate: todayInTimezone(getFarmTimezone()),
      stoppedReason: dto.reason.trim(),
    });
  }

  private async finish(
    t: TreatmentCourse,
    actor: HealthActor,
    to: TreatmentStatus,
    patch: Partial<
      Pick<TreatmentCourse, 'endDate' | 'outcome' | 'stoppedReason'>
    >,
  ): Promise<TreatmentCourse> {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(TreatmentCourse)
        .update(
          { id: t.id, farmId: t.farmId, status: TreatmentStatus.ACTIVE },
          { status: to, ...patch },
        );
      if (!result.affected) {
        throw new ConflictException(
          'This treatment is no longer active — reload and check its status',
        );
      }
      if (t.incidentId) {
        await this.timeline.append(manager, {
          incidentId: t.incidentId,
          farmId: t.farmId,
          type: IncidentEventType.TREATMENT_ENDED,
          message: `Treatment ${to}: ${t.productName}`,
          data: { treatmentId: t.id, status: to },
          actor,
        });
      }
    });
    return this.get(t.farmId, t.id);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // WITHDRAWAL STATUS — consumed by egg/meat sales and the dashboard
  //
  // STOPPED treatments are INCLUDED: a drug that was given and then stopped
  // early still carries its withdrawal. Stopping a course does not un-treat
  // the birds.
  // ═══════════════════════════════════════════════════════════════════════

  async getActiveWithdrawals(
    farmId: string,
    date: string,
  ): Promise<FlockWithdrawalStatus[]> {
    const rows = await this.treatmentRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.flock', 'f')
      .leftJoinAndSelect('f.house', 'h')
      .where('t.farmId = :farmId', { farmId })
      .andWhere(
        `(t.eggWithdrawalEndsOn >= :date OR t.meatWithdrawalEndsOn >= :date OR t.withdrawalUnknown = true)`,
        { date },
      )
      .getMany();
    return this.groupByFlock(rows, date);
  }

  async getFlockWithdrawalStatus(
    farmId: string,
    flockId: string,
    date: string,
  ): Promise<FlockWithdrawalStatus | null> {
    const rows = await this.treatmentRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.flock', 'f')
      .leftJoinAndSelect('f.house', 'h')
      .where('t.farmId = :farmId AND t.flockId = :flockId', { farmId, flockId })
      .andWhere(
        `(t.eggWithdrawalEndsOn >= :date OR t.meatWithdrawalEndsOn >= :date OR t.withdrawalUnknown = true)`,
        { date },
      )
      .getMany();
    return this.groupByFlock(rows, date)[0] ?? null;
  }

  private groupByFlock(
    rows: TreatmentCourse[],
    date: string,
  ): FlockWithdrawalStatus[] {
    const byFlock = new Map<string, FlockWithdrawalStatus>();
    for (const t of rows) {
      let g = byFlock.get(t.flockId);
      if (!g) {
        g = {
          flockId: t.flockId,
          flockName: flockDisplayName(
            t.flock?.name,
            String(t.flock?.type ?? 'flock'),
          ),
          houseName: t.flock?.house?.name ?? null,
          eggsBlockedUntil: null,
          meatBlockedUntil: null,
          hasUnknownWithdrawal: false,
          treatments: [],
        };
        byFlock.set(t.flockId, g);
      }
      if (
        isInForce(t.eggWithdrawalEndsOn, date) &&
        (!g.eggsBlockedUntil || t.eggWithdrawalEndsOn! > g.eggsBlockedUntil)
      ) {
        g.eggsBlockedUntil = t.eggWithdrawalEndsOn;
      }
      if (
        isInForce(t.meatWithdrawalEndsOn, date) &&
        (!g.meatBlockedUntil || t.meatWithdrawalEndsOn! > g.meatBlockedUntil)
      ) {
        g.meatBlockedUntil = t.meatWithdrawalEndsOn;
      }
      if (t.withdrawalUnknown) g.hasUnknownWithdrawal = true;
      g.treatments.push({
        id: t.id,
        productName: t.productName,
        eggWithdrawalEndsOn: t.eggWithdrawalEndsOn,
        meatWithdrawalEndsOn: t.meatWithdrawalEndsOn,
        withdrawalUnknown: t.withdrawalUnknown,
      });
    }
    return [...byFlock.values()];
  }

  // ═══════════════════════════════════════════════════════════════════════

  private assertCanRecord(actor: HealthActor): void {
    if (!canRecordTreatment(actor)) {
      throw new ForbiddenException(
        'Only owners and managers can record treatments',
      );
    }
  }

  private async assertIncidentAcceptsFlock(
    farmId: string,
    incidentId: string,
    flockId: string,
  ): Promise<void> {
    const incident = await this.incidentRepo.findOne({
      where: { id: incidentId, farmId },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    if (incident.status === IncidentStatus.CLOSED) {
      throw new ConflictException(
        'A closed incident cannot receive treatments',
      );
    }
    const inScope = await this.incidentFlockRepo.exists({
      where: { incidentId, flockId },
    });
    if (!inScope) {
      throw new BadRequestException('That flock is not part of this incident');
    }
  }
}
