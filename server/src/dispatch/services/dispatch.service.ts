import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { DataSource, Repository } from 'typeorm';

import { Dispatch } from '../entities/dispatch.entity';
import { DispatchLine } from '../entities/dispatch-line.entity';

import {
  DispatchAuditAction,
  DispatchPurpose,
  DispatchStatus,
} from '../enums/dispatch.enums';

import {
  CancelDispatchInput,
  CreateDispatchInput,
  UpdateDispatchInput,
} from '../interfaces/dispatch.types';

import { DispatchNumberService } from './dispatch-number.service';
import { DispatchAuditService } from './dispatch-audit.service';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class DispatchService {
  constructor(
    private readonly dataSource: DataSource,

    private readonly dispatchNumberService: DispatchNumberService,

    private readonly dispatchAuditService: DispatchAuditService,

    @InjectRepository(Dispatch)
    private readonly dispatchRepository: Repository<Dispatch>,
  ) {}

  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  /**
   * Creates a dispatch in DRAFT status.
   *
   * Responsibilities:
   * - Validate the incoming document.
   * - Prevent duplicate requests using clientRequestId.
   * - Generate a farm-specific dispatch number.
   * - Create the dispatch and its lines.
   * - Record the CREATED audit event.
   *
   * This method does NOT deduct or reserve inventory.
   */
  async createDraft(input: CreateDispatchInput): Promise<Dispatch> {
    this.validateCreateInput(input);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Idempotency check.
        if (input.clientRequestId) {
          const existing = await manager.findOne(Dispatch, {
            where: {
              farmId: input.farmId,
              clientRequestId: input.clientRequestId,
            },
            relations: { lines: true },
          });

          if (existing) {
            return existing;
          }
        }

        const dispatchNumber = await this.dispatchNumberService.generate(
          manager,
          input.farmId,
        );

        const dispatch = manager.create(Dispatch, {
          farmId: input.farmId,

          dispatchNumber,
          dispatchDate: input.dispatchDate,

          purpose: input.purpose,
          status: DispatchStatus.DRAFT,

          receiptStatus: null,

          saleId: input.saleId ?? null,
          buyerId: input.buyerId ?? null,

          destinationFarmId: input.destinationFarmId ?? null,

          recipientName: input.recipientName ?? null,
          recipientPhone: input.recipientPhone ?? null,
          destinationLocation: input.destinationLocation ?? null,

          notes: input.notes ?? null,

          preparedBy: input.actorId,

          clientRequestId: input.clientRequestId ?? null,
        });

        const savedDispatch = await manager.save(Dispatch, dispatch);

        const lines = input.lines.map((line, index) =>
          manager.create(DispatchLine, {
            dispatchId: savedDispatch.id,

            position: index + 1,

            stockItemId: line.stockItemId,
            saleLineId: line.saleLineId ?? null,

            productNameSnapshot: line.productNameSnapshot.trim(),
            unitSnapshot: line.unitSnapshot.trim(),

            quantity: Number(line.quantity),

            saleQuantity:
              line.saleQuantity == null ? null : Number(line.saleQuantity),
            saleUnitSnapshot: line.saleUnitSnapshot?.trim() || null,

            notes: line.notes?.trim() || null,
          }),
        );

        await manager.save(DispatchLine, lines);

        await this.dispatchAuditService.record(manager, {
          farmId: input.farmId,
          dispatchId: savedDispatch.id,
          actorId: input.actorId,
          action: DispatchAuditAction.CREATED,
          metadata: {
            dispatchNumber,
            purpose: input.purpose,
            lineCount: lines.length,
          },
        });

        const result = await manager.findOne(Dispatch, {
          where: {
            id: savedDispatch.id,
            farmId: input.farmId,
          },
          relations: { lines: true },
        });

        if (!result) {
          throw new NotFoundException(
            'Dispatch could not be retrieved after creation',
          );
        }

        return result;
      });
    } catch (error) {
      // A concurrent request may have created the same idempotency key.
      if (input.clientRequestId && this.isUniqueViolation(error)) {
        const existing = await this.dispatchRepository.findOne({
          where: {
            farmId: input.farmId,
            clientRequestId: input.clientRequestId,
          },
          relations: { lines: true },
        });

        if (existing) {
          return existing;
        }
      }

      throw error;
    }
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  /**
   * Retrieves one dispatch scoped to its farm.
   */
  async getById(farmId: string, dispatchId: string): Promise<Dispatch> {
    const dispatch = await this.dispatchRepository.findOne({
      where: {
        id: dispatchId,
        farmId,
      },
      relations: { lines: true },
    });

    if (!dispatch) {
      throw new NotFoundException('Dispatch not found');
    }

    return dispatch;
  }

  // ---------------------------------------------------------------------------
  // UPDATE DRAFT
  // ---------------------------------------------------------------------------

  /**
   * Updates a dispatch while it is still DRAFT.
   *
   * If input.lines is supplied, the existing draft lines
   * are replaced with the supplied collection.
   *
   * Dispatched and cancelled documents cannot be edited.
   */
  async updateDraft(
    farmId: string,
    dispatchId: string,
    actorId: string,
    input: UpdateDispatchInput,
  ): Promise<Dispatch> {
    return this.dataSource.transaction(async (manager) => {
      const dispatch = await manager.findOne(Dispatch, {
        where: {
          id: dispatchId,
          farmId,
        },
        relations: { lines: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!dispatch) {
        throw new NotFoundException('Dispatch not found');
      }

      if (dispatch.status !== DispatchStatus.DRAFT) {
        throw new ConflictException('Only draft dispatches can be edited');
      }

      const before = this.buildAuditSnapshot(dispatch);

      // Apply supplied fields only.
      if (input.dispatchDate !== undefined) {
        this.validateDispatchDate(input.dispatchDate);
        dispatch.dispatchDate = input.dispatchDate;
      }

      if (input.purpose !== undefined) {
        if (!Object.values(DispatchPurpose).includes(input.purpose)) {
          throw new BadRequestException('Invalid dispatch purpose');
        }
        dispatch.purpose = input.purpose;
      }

      if (input.saleId !== undefined) {
        dispatch.saleId = input.saleId;
      }

      if (input.buyerId !== undefined) {
        dispatch.buyerId = input.buyerId;
      }

      if (input.destinationFarmId !== undefined) {
        dispatch.destinationFarmId = input.destinationFarmId;
      }

      if (input.recipientName !== undefined) {
        dispatch.recipientName = input.recipientName;
      }

      if (input.recipientPhone !== undefined) {
        dispatch.recipientPhone = input.recipientPhone;
      }

      if (input.destinationLocation !== undefined) {
        dispatch.destinationLocation = input.destinationLocation;
      }

      if (input.notes !== undefined) {
        dispatch.notes = input.notes;
      }

      const resultingLines = input.lines ?? dispatch.lines;

      this.validateDispatchDocument({
        purpose: dispatch.purpose,
        saleId: dispatch.saleId,
        destinationFarmId: dispatch.destinationFarmId,
        destinationLocation: dispatch.destinationLocation,
        lines: resultingLines,
      });

      await manager.save(Dispatch, dispatch);

      if (input.lines !== undefined) {
        // Replacing lines is safe only while the dispatch is DRAFT.
        await manager.delete(DispatchLine, {
          dispatchId: dispatch.id,
        });

        const newLines = input.lines.map((line, index) =>
          manager.create(DispatchLine, {
            dispatchId: dispatch.id,
            position: index + 1,
            stockItemId: line.stockItemId,
            saleLineId: line.saleLineId ?? null,
            productNameSnapshot: line.productNameSnapshot.trim(),
            unitSnapshot: line.unitSnapshot.trim(),
            quantity: Number(line.quantity),
            saleQuantity:
              line.saleQuantity == null ? null : Number(line.saleQuantity),
            saleUnitSnapshot: line.saleUnitSnapshot?.trim() || null,
            notes: line.notes?.trim() || null,
          }),
        );

        await manager.save(DispatchLine, newLines);
      }

      const updated = await manager.findOne(Dispatch, {
        where: {
          id: dispatch.id,
          farmId,
        },
        relations: { lines: true },
      });

      if (!updated) {
        throw new NotFoundException('Dispatch not found after update');
      }

      await this.dispatchAuditService.record(manager, {
        farmId,
        dispatchId,
        actorId,
        action: DispatchAuditAction.UPDATED,
        changes: {
          before,
          after: this.buildAuditSnapshot(updated),
        },
      });

      return updated;
    });
  }

  // ---------------------------------------------------------------------------
  // MARK READY
  // ---------------------------------------------------------------------------

  /**
   * Moves a complete draft to READY.
   *
   * READY means the dispatch document is operationally complete.
   * It does NOT mean stock has been reserved or deducted.
   */
  async markReady(
    farmId: string,
    dispatchId: string,
    actorId: string,
  ): Promise<Dispatch> {
    return this.dataSource.transaction(async (manager) => {
      const dispatch = await manager.findOne(Dispatch, {
        where: {
          id: dispatchId,
          farmId,
        },
        relations: { lines: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!dispatch) {
        throw new NotFoundException('Dispatch not found');
      }

      if (dispatch.status !== DispatchStatus.DRAFT) {
        throw new ConflictException(
          'Only draft dispatches can be marked ready',
        );
      }

      this.validateDispatchDocument({
        purpose: dispatch.purpose,
        saleId: dispatch.saleId,
        destinationFarmId: dispatch.destinationFarmId,
        destinationLocation: dispatch.destinationLocation,
        lines: dispatch.lines,
      });

      if (!dispatch.recipientName?.trim()) {
        throw new BadRequestException(
          'A recipient name is required before marking the dispatch ready',
        );
      }

      dispatch.status = DispatchStatus.READY;
      dispatch.readyAt = new Date();

      await manager.save(Dispatch, dispatch);

      await this.dispatchAuditService.record(manager, {
        farmId,
        dispatchId,
        actorId,
        action: DispatchAuditAction.MARKED_READY,
        changes: {
          status: {
            from: DispatchStatus.DRAFT,
            to: DispatchStatus.READY,
          },
        },
      });

      return manager.findOneOrFail(Dispatch, {
        where: {
          id: dispatchId,
          farmId,
        },
        relations: { lines: true },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // AUTHORIZE
  // ---------------------------------------------------------------------------

  /**
   * Approves a READY dispatch for physical release.
   *
   * Authorization is a control checkpoint only. It does not reserve,
   * issue, or otherwise mutate inventory. Physical release will be handled
   * by a separate workflow integrated with Inventory.
   */
  async authorize(
    farmId: string,
    dispatchId: string,
    actorId: string,
  ): Promise<Dispatch> {
    if (!actorId) {
      throw new BadRequestException('Actor ID is required');
    }

    return this.dataSource.transaction(async (manager) => {
      // Lock only the dispatch row. Do not join lines in a pessimistic-lock
      // query: PostgreSQL can reject FOR UPDATE on the nullable side of a
      // TypeORM-generated LEFT JOIN.
      const dispatch = await manager.findOne(Dispatch, {
        where: { id: dispatchId, farmId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!dispatch) {
        throw new NotFoundException('Dispatch not found');
      }

      if (dispatch.status !== DispatchStatus.READY) {
        throw new ConflictException(
          'Only ready dispatches can be authorized',
        );
      }

      const authorizedAt = new Date();
      dispatch.status = DispatchStatus.AUTHORIZED;
      dispatch.authorizedBy = actorId;
      dispatch.authorizedAt = authorizedAt;

      await manager.save(Dispatch, dispatch);

      await this.dispatchAuditService.record(manager, {
        farmId,
        dispatchId,
        actorId,
        action: DispatchAuditAction.AUTHORIZED,
        changes: {
          status: {
            from: DispatchStatus.READY,
            to: DispatchStatus.AUTHORIZED,
          },
          authorizedBy: actorId,
          authorizedAt: authorizedAt.toISOString(),
        },
      });

      return manager.findOneOrFail(Dispatch, {
        where: { id: dispatchId, farmId },
        relations: { lines: true },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // CANCEL
  // ---------------------------------------------------------------------------

  /**
   * Cancels a dispatch before physical release.
   *
   * A DISPATCHED dispatch cannot be cancelled through this method.
   * A dispatched correction/return needs a separate controlled workflow.
   */
  async cancel(input: CancelDispatchInput): Promise<Dispatch> {
    const { farmId, dispatchId, actorId, reason } = input;

    if (!reason?.trim()) {
      throw new BadRequestException('A cancellation reason is required');
    }

    return this.dataSource.transaction(async (manager) => {
      const dispatch = await manager.findOne(Dispatch, {
        where: {
          id: dispatchId,
          farmId,
        },
        relations: { lines: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!dispatch) {
        throw new NotFoundException('Dispatch not found');
      }

      if (
        dispatch.status !== DispatchStatus.DRAFT &&
        dispatch.status !== DispatchStatus.READY
      ) {
        throw new ConflictException(
          'Only draft or ready dispatches can be cancelled',
        );
      }

      const previousStatus = dispatch.status;
      const cancellationReason = reason.trim();

      dispatch.status = DispatchStatus.CANCELLED;
      dispatch.cancelledAt = new Date();
      dispatch.cancelledBy = actorId;
      dispatch.cancellationReason = cancellationReason;

      await manager.save(Dispatch, dispatch);

      await this.dispatchAuditService.record(manager, {
        farmId,
        dispatchId,
        actorId,
        action: DispatchAuditAction.CANCELLED,
        reason: cancellationReason,
        changes: {
          status: {
            from: previousStatus,
            to: DispatchStatus.CANCELLED,
          },
        },
      });

      return manager.findOneOrFail(Dispatch, {
        where: {
          id: dispatchId,
          farmId,
        },
        relations: { lines: true },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // VALIDATION
  // ---------------------------------------------------------------------------

  private validateCreateInput(input: CreateDispatchInput): void {
    if (!input.farmId) {
      throw new BadRequestException('Farm ID is required');
    }

    if (!input.actorId) {
      throw new BadRequestException('Actor ID is required');
    }

    this.validateDispatchDate(input.dispatchDate);

    if (!Object.values(DispatchPurpose).includes(input.purpose)) {
      throw new BadRequestException('Invalid dispatch purpose');
    }

    this.validateDispatchDocument({
      purpose: input.purpose,
      saleId: input.saleId ?? null,
      destinationFarmId: input.destinationFarmId ?? null,
      destinationLocation: input.destinationLocation ?? null,
      lines: input.lines,
    });

    if (input.clientRequestId && !this.isUuid(input.clientRequestId)) {
      throw new BadRequestException('clientRequestId must be a valid UUID');
    }
  }

  /**
   * Shared document validation.
   *
   * This checks document completeness, not the existence or
   * availability of external Sales/Inventory records.
   */
  private validateDispatchDocument(input: {
    purpose: DispatchPurpose;
    saleId: string | null;
    destinationFarmId: string | null;
    destinationLocation: string | null;
    lines: Array<{
      stockItemId: string;
      saleLineId?: string | null;
      productNameSnapshot: string;
      unitSnapshot: string;
      quantity: number | string;
      saleQuantity?: number | string | null;
      saleUnitSnapshot?: string | null;
    }>;
  }): void {
    if (!input.lines?.length) {
      throw new BadRequestException(
        'A dispatch must contain at least one line',
      );
    }

    if (input.purpose === DispatchPurpose.SALE && !input.saleId) {
      throw new BadRequestException(
        'A sale reference is required for a sale dispatch',
      );
    }

    if (
      input.purpose === DispatchPurpose.TRANSFER &&
      !input.destinationFarmId &&
      !input.destinationLocation
    ) {
      throw new BadRequestException(
        'A destination farm or location is required for a transfer',
      );
    }

    for (const line of input.lines) {
      if (!line.stockItemId) {
        throw new BadRequestException(
          'Every dispatch line must reference a stock item',
        );
      }

      if (!line.productNameSnapshot?.trim()) {
        throw new BadRequestException(
          'Every dispatch line must have a product name',
        );
      }

      if (!line.unitSnapshot?.trim()) {
        throw new BadRequestException('Every dispatch line must have a unit');
      }

      const quantity = Number(line.quantity);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new BadRequestException(
          'Dispatch quantities must be greater than zero',
        );
      }

      if (line.saleQuantity != null) {
        const saleQuantity = Number(line.saleQuantity);

        if (!Number.isFinite(saleQuantity) || saleQuantity <= 0) {
          throw new BadRequestException(
            'Sale quantities must be greater than zero',
          );
        }

        if (!line.saleUnitSnapshot?.trim()) {
          throw new BadRequestException(
            'A sale unit is required when a sale quantity is supplied',
          );
        }
      } else if (line.saleUnitSnapshot?.trim()) {
        throw new BadRequestException(
          'A sale quantity is required when a sale unit is supplied',
        );
      }

      if (line.saleLineId && !input.saleId) {
        throw new BadRequestException(
          'A sale line reference requires a sale reference',
        );
      }
    }
  }

  private validateDispatchDate(value: string): void {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException('Dispatch date must use YYYY-MM-DD format');
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException('A valid dispatch date is required');
    }
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );
  }

  // ---------------------------------------------------------------------------
  // AUDIT SNAPSHOT
  // ---------------------------------------------------------------------------

  private buildAuditSnapshot(dispatch: Dispatch) {
    return {
      dispatchNumber: dispatch.dispatchNumber,
      dispatchDate: dispatch.dispatchDate,
      purpose: dispatch.purpose,
      status: dispatch.status,

      saleId: dispatch.saleId,
      buyerId: dispatch.buyerId,

      destinationFarmId: dispatch.destinationFarmId,

      recipientName: dispatch.recipientName,
      recipientPhone: dispatch.recipientPhone,
      destinationLocation: dispatch.destinationLocation,

      notes: dispatch.notes,

      lines: (dispatch.lines ?? []).map((line) => ({
        id: line.id,

        stockItemId: line.stockItemId,
        saleLineId: line.saleLineId,

        productNameSnapshot: line.productNameSnapshot,

        quantity: line.quantity,
        unitSnapshot: line.unitSnapshot,

        saleQuantity: line.saleQuantity,
        saleUnitSnapshot: line.saleUnitSnapshot,

        notes: line.notes,
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // DATABASE ERROR HANDLING
  // ---------------------------------------------------------------------------

  private isUniqueViolation(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) {
      return false;
    }

    const candidate = error as {
      code?: string;
      driverError?: {
        code?: string;
      };
    };

    return (
      candidate.code === '23505' || candidate.driverError?.code === '23505'
    );
  }
}
