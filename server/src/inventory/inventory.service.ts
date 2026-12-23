import { resolveUserReferences } from '../common/utils/user-reference.util';
import { UserReferenceDto } from '../common/dto/user-reference.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { isUUID } from 'class-validator';
import {
  Between,
  DataSource,
  EntityManager,
  In,
  IsNull,
  LessThan,
  LessThanOrEqual,
  MoreThan,
  MoreThanOrEqual,
  Not,
} from 'typeorm';

import {
  CreateStockAdjustmentDto,
  CreateStockConsumptionDto,
  CreateStockItemDto,
  CreateStockPurchaseDto,
  CurrentStockDto,
  StockAdjustmentDto,
  StockAlertDto,
  StockLotDto,
  StockStatusSummaryDto,
  UpdateStockItemDto,
} from './dto/inventory.dto';
import {
  CurrentStock,
  LotAllocation,
  StockAdjustment,
  StockAlert,
  StockConsumption,
  StockItem,
  StockLot,
  StockPurchase,
} from './index';
import {
  StockAdjustmentReason,
  StockAlertSeverity,
  StockAlertStatus,
  StockAlertType,
  StockCategory,
  StockConsumptionSource,
  StockLotFilter,
  StockLotSource,
  StockStatus,
  StockUnit,
} from './enums/stock.enums';
import {
  AdjustmentRecordedPayload,
  AlertRaisedPayload,
  ConsumptionRecordedPayload,
  ConsumptionVoidedPayload,
  InventoryEvent,
  InventoryEvents,
  PurchaseRecordedPayload,
  PurchaseVoidedPayload,
} from './events/inventory.events';
import type { StockChangedPayload } from './events/inventory.events';
import {
  QTY_EPSILON,
  addDaysISO,
  computeStockStatus,
  daysBetweenISO,
  isUniqueViolation,
  round2,
  round3,
  round4,
  todayISO,
  toDateOnly,
  truncate,
} from './utils/inventory.utils';

// ─────────────────────────────────────────────────────────────────────────────
// Public input/option types
// ─────────────────────────────────────────────────────────────────────────────

import {
  ConsumeInput,
  ConsumptionFilters,
  AdjustmentFilters,
  LotFilters,
  FinanceAckKind,
  FINANCE_REPLAY_AFTER_MINUTES,
  AllocationMode,
  DesiredAlert,
  MANAGED_ALERT_TYPES,
  EXPIRY_WARNING_DAYS,
  DEFAULT_EXPIRY_WARNING_DAYS,
  SUMMARY_EXPIRY_WINDOW_DAYS,
  EDITABLE_ITEM_FIELDS,
} from './enums/input-options.type';

/** What to call the record that owns a deduction, for the "can't void" message. */
const CONSUMPTION_OWNER_LABEL: Record<StockConsumptionSource, string> = {
  [StockConsumptionSource.MANUAL]: 'manual entry',
  [StockConsumptionSource.FLOCK_RECORD]: 'flock daily record',
  [StockConsumptionSource.HEALTH_EVENT]: 'health event',
  [StockConsumptionSource.VACCINATION]: 'vaccination record',
  [StockConsumptionSource.DISPATCH]: 'dispatch record',
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * InventoryService
 *
 * Design rules:
 *  1. Tenancy: every lookup is scoped by farmId.
 *  2. Every stock mutation runs in ONE transaction and starts by locking the
 *     (farm, item) CurrentStock row, which serialises concurrent writers.
 *  3. Stock is physical LOTS. Consumption/adjustments allocate across lots
 *     earliest-expiry-first then oldest-first; cost comes from the lots used.
 *     Expired lots are never consumed (they must be written off).
 *  4. Cost reaches Finance on CONSUMPTION (or write-off), never on purchase.
 *  5. Nothing is edited or deleted; mistakes are voided and stock restored.
 *  6. Events are emitted AFTER commit. Finance cost events are also covered by
 *     a reconciliation sweep (financePostedAt outbox).
 *
 * Composing into another module's transaction (e.g. a flock daily record):
 *  pass that transaction's EntityManager as the last argument, then after the
 *  OUTER transaction commits call `inventory.flushEvents(manager)`:
 *
 *    const qr = this.dataSource.createQueryRunner();
 *    await qr.connect(); await qr.startTransaction();
 *    try {
 *      const record = await qr.manager.save(...);
 *      await this.inventory.syncConsumptionForSource({ ... }, qr.manager);
 *      await qr.commitTransaction();
 *    } catch (e) { await qr.rollbackTransaction(); throw e; }
 *    finally { await qr.release(); }
 *    await this.inventory.flushEvents(qr.manager);
 */
@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);
  private readonly pendingEvents = new WeakMap<
    EntityManager,
    InventoryEvent[]
  >();

  constructor(
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private get db(): EntityManager {
    return this.dataSource.manager;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // STOCK ITEMS
  // ───────────────────────────────────────────────────────────────────────────

  async createStockItem(
    farmId: string,
    dto: CreateStockItemDto,
  ): Promise<StockItem> {
    const purchaseUnit = dto.purchaseUnit ?? null;
    const factor = this.resolveUnitFactor(
      dto.unit,
      purchaseUnit,
      dto.unitsPerPurchaseUnit ?? null,
    );

    const item = this.db.create(StockItem, {
      farmId,
      category: dto.category,
      name: dto.name.trim(),
      description: dto.description ?? null,
      unit: dto.unit,
      purchaseUnit,
      unitsPerPurchaseUnit: factor,
      minStockLevel: dto.minStockLevel,
      optimalStockDays: dto.optimalStockDays,
      leadTimeDays: dto.leadTimeDays ?? 3,
      notes: dto.notes ?? null,
      isActive: true,
    });

    try {
      return await this.db.save(item);
    } catch (err) {
      this.rethrowDuplicateName(err);
    }
  }

  async getStockItems(
    farmId: string,
    category?: StockCategory,
    includeInactive = false,
  ): Promise<StockItem[]> {
    this.assertCategory(category);
    return this.db.find(StockItem, {
      where: {
        farmId,
        ...(includeInactive ? {} : { isActive: true }),
        ...(category ? { category } : {}),
      },
      order: { category: 'ASC', name: 'ASC' },
    });
  }

  async updateStockItem(
    farmId: string,
    itemId: string,
    dto: UpdateStockItemDto,
  ): Promise<StockItem> {
    const item = await this.getItem(this.db, farmId, itemId);

    const unitFieldsChanged =
      (dto.unit !== undefined && dto.unit !== item.unit) ||
      (dto.purchaseUnit !== undefined &&
        dto.purchaseUnit !== item.purchaseUnit) ||
      (dto.unitsPerPurchaseUnit !== undefined &&
        dto.unitsPerPurchaseUnit !== item.unitsPerPurchaseUnit);

    if (unitFieldsChanged) {
      const lots = await this.db.count(StockLot, { where: { farmId, itemId } });
      if (lots > 0) {
        throw new ConflictException(
          'Units cannot be changed once stock has been recorded for this item. Create a new item instead.',
        );
      }
      const unit = dto.unit ?? item.unit;
      const purchaseUnit =
        dto.purchaseUnit !== undefined ? dto.purchaseUnit : item.purchaseUnit;
      const explicit =
        dto.unitsPerPurchaseUnit !== undefined
          ? dto.unitsPerPurchaseUnit
          : purchaseUnit && purchaseUnit !== unit
            ? item.unitsPerPurchaseUnit
            : null;
      item.unitsPerPurchaseUnit = this.resolveUnitFactor(
        unit,
        purchaseUnit ?? null,
        explicit,
      );
    }

    if (dto.isActive === false && item.isActive) {
      const stock = await this.db.findOne(CurrentStock, {
        where: { farmId, itemId },
      });
      if (stock && stock.quantityOnHand > QTY_EPSILON) {
        throw new ConflictException(
          'This item still has stock on hand. Use it up or write it off before deactivating.',
        );
      }
    }

    // Explicit allow-list: never mass-assign the raw body.
    const patch: Record<string, unknown> = {};
    for (const key of EDITABLE_ITEM_FIELDS) {
      const value = dto[key];
      if (value !== undefined) patch[key] = value;
    }
    if (typeof patch.name === 'string') patch.name = patch.name.trim();
    const { unitsPerPurchaseUnit: _ignored, ...safePatch } = patch;
    Object.assign(item, safePatch);

    let saved: StockItem;
    try {
      saved = await this.db.save(item);
    } catch (err) {
      this.rethrowDuplicateName(err);
    }

    // Thresholds may have changed: re-evaluate (no-op if the item has no stock row yet).
    await this.handleStockChanged({ farmId, itemId });
    return saved;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PURCHASES
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Records a purchase and creates one lot. Does NOT expense anything: the cost
   * is recognised when the stock is consumed or written off.
   */
  async recordPurchase(
    farmId: string,
    userId: string,
    dto: CreateStockPurchaseDto,
    manager?: EntityManager,
  ): Promise<StockPurchase> {
    return this.withTransaction(manager, async (tx) => {
      const item = await this.getActiveItem(tx, farmId, dto.itemId);
      const today = todayISO();
      const purchaseDate = toDateOnly(dto.purchaseDate);
      const expiryDate = dto.expiryDate ? toDateOnly(dto.expiryDate) : null;

      this.assertNotFuture(purchaseDate, 'Purchase date');
      if (expiryDate && expiryDate < purchaseDate) {
        throw new BadRequestException(
          'Expiry date is before the purchase date',
        );
      }
      if (expiryDate && expiryDate < today) {
        throw new BadRequestException(
          'This batch has already expired and cannot be added to stock',
        );
      }

      const baseQuantity = round3(dto.quantity * item.unitsPerPurchaseUnit);
      if (baseQuantity <= 0) {
        throw new BadRequestException('Quantity is too small');
      }
      const costPerBaseUnit = round4(
        dto.costPerUnit / item.unitsPerPurchaseUnit,
      );
      const totalCost = round2(dto.quantity * dto.costPerUnit);

      // Credit terms and any payment made at the time. Finance books these;
      // we only check they make sense.
      const dueDate = dto.dueDate ? toDateOnly(dto.dueDate) : null;
      if (dueDate && dueDate < purchaseDate) {
        throw new BadRequestException('Due date is before the purchase date');
      }
      const payment = dto.payment ?? null;
      const paidAmount = payment ? round2(payment.amount) : null;
      let paidDate: string | null = null;
      if (payment && paidAmount !== null) {
        if (paidAmount > totalCost + 0.005) {
          throw new BadRequestException(
            `The payment (${paidAmount}) is more than the purchase total (${totalCost})`,
          );
        }
        paidDate = payment.paidDate
          ? toDateOnly(payment.paidDate)
          : purchaseDate;
        this.assertNotFuture(paidDate, 'Payment date');
        if (paidDate < purchaseDate) {
          throw new BadRequestException(
            'Payment date is before the purchase date',
          );
        }
      }

      const stock = await this.lockCurrentStock(tx, farmId, item.id);

      const purchase = await tx.save(
        tx.create(StockPurchase, {
          farmId,
          itemId: item.id,
          purchaseDate,
          quantity: dto.quantity,
          costPerUnit: dto.costPerUnit,
          baseQuantity,
          costPerBaseUnit,
          totalCost,
          supplierName: dto.supplierName.trim(),
          supplierPhone: dto.supplierPhone ?? null,
          batchNumber: dto.batchNumber ?? null,
          expiryDate,
          deliveryDate: dto.deliveryDate ? toDateOnly(dto.deliveryDate) : null,
          invoiceNumber: dto.invoiceNumber ?? null,
          qualityCheck: dto.qualityCheck ? { ...dto.qualityCheck } : null,
          dueDate,
          paidAmount,
          paidDate,
          paymentMethod: payment?.method ?? null,
          paymentReference: payment?.reference?.trim() || null,
          notes: dto.notes ?? null,
          recordedBy: userId,
        }),
      );

      const lot = await tx.save(
        tx.create(StockLot, {
          farmId,
          itemId: item.id,
          sourceType: StockLotSource.PURCHASE,
          purchaseId: purchase.id,
          batchNumber: dto.batchNumber ?? null,
          expiryDate,
          receivedDate: purchaseDate,
          quantityReceived: baseQuantity,
          quantityRemaining: baseQuantity,
          costPerBaseUnit,
        }),
      );

      stock.quantityOnHand = round3(stock.quantityOnHand + baseQuantity);
      stock.lastUpdated = new Date();
      await tx.save(stock);

      if (dto.qualityCheck?.passedQC === false) {
        await this.createAlertIfAbsent(tx, {
          farmId,
          itemId: item.id,
          lotId: lot.id,
          alertType: StockAlertType.QUALITY_ISSUE,
          severity: StockAlertSeverity.WARNING,
          dedupeKey: `quality:purchase:${purchase.id}`,
          message: `${item.name}: delivery from ${purchase.supplierName} failed the quality check. Inspect before use.`,
        });
      }

      this.queueEvent(
        tx,
        InventoryEvents.PURCHASE_RECORDED,
        this.purchaseRecordedPayload(purchase, item, lot.id),
      );
      this.queueStockChanged(tx, farmId, item.id);
      return purchase;
    });
  }

  /** Voids a purchase, only if none of its stock has been used or adjusted. */
  async voidPurchase(
    farmId: string,
    userId: string,
    purchaseId: string,
    reason: string,
    manager?: EntityManager,
  ): Promise<StockPurchase> {
    return this.withTransaction(manager, async (tx) => {
      const probe = await tx.findOne(StockPurchase, {
        where: { id: purchaseId, farmId },
      });
      if (!probe) throw new NotFoundException('Purchase not found');

      const stock = await this.lockCurrentStock(tx, farmId, probe.itemId);
      const purchase = await tx.findOne(StockPurchase, {
        where: { id: purchaseId, farmId },
      });
      if (!purchase) throw new NotFoundException('Purchase not found');
      if (purchase.voidedAt) {
        throw new ConflictException('Purchase is already voided');
      }

      const lot = await tx.findOne(StockLot, { where: { purchaseId, farmId } });
      if (!lot)
        throw new NotFoundException('Stock lot for this purchase not found');
      if (lot.quantityRemaining + QTY_EPSILON < lot.quantityReceived) {
        throw new ConflictException(
          'Part of this delivery has already been used or adjusted. Record an adjustment instead of voiding it.',
        );
      }

      lot.quantityRemaining = 0;
      await tx.save(lot);

      purchase.voidedAt = new Date();
      purchase.voidedBy = userId;
      purchase.voidReason = reason;
      await tx.save(purchase);

      stock.quantityOnHand = round3(
        stock.quantityOnHand - lot.quantityReceived,
      );
      stock.lastUpdated = new Date();
      await tx.save(stock);

      const payload: PurchaseVoidedPayload = {
        purchaseId,
        farmId,
        itemId: purchase.itemId,
        totalCost: purchase.totalCost,
        reason,
      };
      this.queueEvent(tx, InventoryEvents.PURCHASE_VOIDED, payload);
      this.queueStockChanged(tx, farmId, purchase.itemId);
      return purchase;
    });
  }

  async getPurchases(
    farmId: string,
    itemId: string,
    limit: number,
    offset: number,
  ): Promise<StockPurchase[]> {
    return this.db.find(StockPurchase, {
      where: { farmId, itemId },
      order: { purchaseDate: 'DESC', createdAt: 'DESC' },
      take: this.clampLimit(limit),
      skip: Math.max(0, offset),
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CONSUMPTION
  // ───────────────────────────────────────────────────────────────────────────

  /** Manual / API consumption. Operational modules should prefer syncConsumptionForSource. */
  async recordConsumption(
    farmId: string,
    userId: string,
    dto: CreateStockConsumptionDto,
    manager?: EntityManager,
  ): Promise<StockConsumption> {
    const sourceType = dto.sourceType ?? StockConsumptionSource.MANUAL;
    if (dto.sourceId && sourceType === StockConsumptionSource.MANUAL) {
      throw new BadRequestException(
        'sourceType is required when sourceId is given',
      );
    }
    return this.withTransaction(manager, (tx) =>
      this.consume(tx, {
        farmId,
        itemId: dto.itemId,
        quantity: dto.quantity,
        consumptionDate: dto.consumptionDate,
        userId,
        flockId: dto.flockId ?? null,
        sourceType,
        sourceId: dto.sourceId ?? null,
        reason: dto.consumptionReason ?? null,
        notes: dto.notes ?? null,
      }),
    );
  }

  /**
   * Idempotent deduction for an operational record (flock daily record, health
   * event, vaccination). Replaces any active deduction for the same
   * (item, sourceType, sourceId): call it again when the record is edited.
   * quantity <= 0 just removes the existing deduction. Throws if the item does
   * not exist for this farm (it never silently skips).
   *
   * If one source uses the same item twice, sum the quantities before calling.
   */
  async syncConsumptionForSource(
    input: ConsumeInput & {
      sourceType: StockConsumptionSource;
      sourceId: string;
    },
    manager?: EntityManager,
  ): Promise<StockConsumption | null> {
    if (input.sourceType === StockConsumptionSource.MANUAL) {
      throw new BadRequestException(
        'syncConsumptionForSource needs a real source',
      );
    }
    return this.withTransaction(manager, async (tx) => {
      await this.getItem(tx, input.farmId, input.itemId);
      const stock = await this.lockCurrentStock(tx, input.farmId, input.itemId);

      const existing = await tx.findOne(StockConsumption, {
        where: {
          farmId: input.farmId,
          itemId: input.itemId,
          sourceType: input.sourceType,
          sourceId: input.sourceId,
          voidedAt: IsNull(),
        },
      });
      if (existing) {
        await this.applyConsumptionVoid(
          tx,
          stock,
          existing,
          input.userId,
          'Replaced by updated source record',
        );
      }
      if (round3(input.quantity) <= 0) return null;
      return this.consume(tx, input);
    });
  }

  /** Call when the operational record is deleted. Returns how many deductions were reversed. */
  async voidConsumptionsForSource(
    farmId: string,
    sourceType: StockConsumptionSource,
    sourceId: string,
    userId: string | null,
    reason: string,
    manager?: EntityManager,
  ): Promise<number> {
    return this.withTransaction(manager, async (tx) => {
      const active = await tx.find(StockConsumption, {
        where: { farmId, sourceType, sourceId, voidedAt: IsNull() },
        order: { itemId: 'ASC' }, // deterministic lock order
      });
      for (const consumption of active) {
        const stock = await this.lockCurrentStock(
          tx,
          farmId,
          consumption.itemId,
        );
        const fresh = await tx.findOne(StockConsumption, {
          where: { id: consumption.id },
        });
        if (fresh && !fresh.voidedAt) {
          await this.applyConsumptionVoid(tx, stock, fresh, userId, reason);
        }
      }
      return active.length;
    });
  }

  /**
   * Voids one consumption and restores stock to the exact lots it came from.
   *
   * `requireManual` is set by the HTTP endpoint. A deduction made on behalf of
   * a flock record (or a vaccination, or a health event) belongs to THAT
   * record: voiding it here would restore the stock and reverse the cost in
   * Finance while the record still says the stock was used, and the next edit
   * of the record would quietly deduct it again. Those are changed by editing
   * or deleting the record, which reaches here through
   * syncConsumptionForSource / voidConsumptionsForSource instead.
   */
  async voidConsumption(
    farmId: string,
    userId: string,
    consumptionId: string,
    reason: string,
    manager?: EntityManager,
    opts: { requireManual?: boolean } = {},
  ): Promise<StockConsumption> {
    return this.withTransaction(manager, async (tx) => {
      const probe = await tx.findOne(StockConsumption, {
        where: { id: consumptionId, farmId },
      });
      if (!probe) throw new NotFoundException('Consumption record not found');

      const stock = await this.lockCurrentStock(tx, farmId, probe.itemId);
      const consumption = await tx.findOne(StockConsumption, {
        where: { id: consumptionId, farmId },
      });
      if (!consumption)
        throw new NotFoundException('Consumption record not found');
      if (consumption.voidedAt) {
        throw new ConflictException('Consumption is already voided');
      }
      if (
        opts.requireManual &&
        consumption.sourceType !== StockConsumptionSource.MANUAL
      ) {
        throw new ConflictException(
          `This usage was recorded by a ${CONSUMPTION_OWNER_LABEL[consumption.sourceType]}. Change or delete that record instead; voiding it here would leave the record and your stock out of step.`,
        );
      }
      await this.applyConsumptionVoid(tx, stock, consumption, userId, reason);
      return consumption;
    });
  }

  async getConsumptions(
    farmId: string,
    filters: ConsumptionFilters,
  ): Promise<StockConsumption[]> {
    if (filters.itemId && !isUUID(filters.itemId)) {
      throw new BadRequestException('itemId must be a UUID');
    }
    if (filters.flockId && !isUUID(filters.flockId)) {
      throw new BadRequestException('flockId must be a UUID');
    }
    for (const [name, value] of [
      ['from', filters.from],
      ['to', filters.to],
    ] as const) {
      if (value && !ISO_DAY.test(value)) {
        throw new BadRequestException(`${name} must be YYYY-MM-DD`);
      }
    }
    if (filters.from && filters.to && filters.from > filters.to) {
      throw new BadRequestException('from must be on or before to');
    }
    if (
      filters.sourceType &&
      !Object.values(StockConsumptionSource).includes(filters.sourceType)
    ) {
      throw new BadRequestException('Unknown source type');
    }

    const consumptionDate =
      filters.from && filters.to
        ? Between(filters.from, filters.to)
        : filters.from
          ? MoreThanOrEqual(filters.from)
          : filters.to
            ? LessThanOrEqual(filters.to)
            : undefined;

    return this.db.find(StockConsumption, {
      where: {
        farmId,
        ...(filters.itemId ? { itemId: filters.itemId } : {}),
        ...(filters.flockId ? { flockId: filters.flockId } : {}),
        ...(filters.sourceType ? { sourceType: filters.sourceType } : {}),
        ...(consumptionDate ? { consumptionDate } : {}),
        ...(filters.includeVoided === false ? { voidedAt: IsNull() } : {}),
      },
      order: { consumptionDate: 'DESC', createdAt: 'DESC' },
      take: this.clampLimit(filters.limit),
      skip: Math.max(0, filters.offset),
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ADJUSTMENTS
  // ───────────────────────────────────────────────────────────────────────────

  async recordAdjustment(
    farmId: string,
    userId: string,
    dto: CreateStockAdjustmentDto,
    manager?: EntityManager,
  ): Promise<StockAdjustment> {
    return this.withTransaction(manager, async (tx) => {
      const item = await this.getItem(tx, farmId, dto.itemId);
      const adjustmentDate = toDateOnly(dto.adjustmentDate);
      this.assertNotFuture(adjustmentDate, 'Adjustment date');

      const stock = await this.lockCurrentStock(tx, farmId, item.id);

      let change: number;
      let countedQuantity: number | null = null;
      if (dto.reason === StockAdjustmentReason.RECOUNT) {
        if (dto.countedQuantity === undefined || dto.countedQuantity < 0) {
          throw new BadRequestException(
            'countedQuantity is required for a recount',
          );
        }
        countedQuantity = round3(dto.countedQuantity);
        change = round3(countedQuantity - stock.quantityOnHand);
        if (Math.abs(change) <= QTY_EPSILON) {
          throw new BadRequestException(
            'The counted quantity matches the system balance; no adjustment needed',
          );
        }
      } else {
        if (dto.quantity === undefined || !(dto.quantity > 0)) {
          throw new BadRequestException('quantity must be greater than zero');
        }
        change = -round3(dto.quantity);
      }

      let totalCost = 0;
      let allocations: LotAllocation[];

      if (change < 0) {
        const result = await this.allocateFromLots(tx, {
          farmId,
          item,
          quantity: -change,
          asOfDate: adjustmentDate,
          mode:
            dto.reason === StockAdjustmentReason.EXPIRED ? 'expired' : 'any',
        });
        allocations = result.allocations;
        totalCost = result.totalCost;
      } else {
        // Surplus found on a recount: valued at the most recent lot's cost.
        const reference = await tx.findOne(StockLot, {
          where: { farmId, itemId: item.id },
          order: { receivedDate: 'DESC', createdAt: 'DESC' },
        });
        const unitCost = reference?.costPerBaseUnit ?? 0;
        const lot = await tx.save(
          tx.create(StockLot, {
            farmId,
            itemId: item.id,
            sourceType: StockLotSource.ADJUSTMENT,
            purchaseId: null,
            batchNumber: null,
            expiryDate: null,
            receivedDate: adjustmentDate,
            quantityReceived: change,
            quantityRemaining: change,
            costPerBaseUnit: unitCost,
          }),
        );
        allocations = [
          {
            lotId: lot.id,
            batchNumber: null,
            expiryDate: null,
            quantity: change,
            costPerBaseUnit: unitCost,
          },
        ];
        totalCost = round2(change * unitCost);
      }

      stock.quantityOnHand = round3(stock.quantityOnHand + change);
      stock.lastUpdated = new Date();
      await tx.save(stock);

      const adjustment = await tx.save(
        tx.create(StockAdjustment, {
          farmId,
          itemId: item.id,
          adjustmentDate,
          quantityChange: change,
          countedQuantity,
          reason: dto.reason,
          description: dto.description.trim(),
          totalCost,
          allocations,
          recordedBy: userId,
        }),
      );

      if (
        dto.reason === StockAdjustmentReason.SPOILAGE ||
        dto.reason === StockAdjustmentReason.DAMAGED
      ) {
        await this.createAlertIfAbsent(tx, {
          farmId,
          itemId: item.id,
          lotId: null,
          alertType: StockAlertType.QUALITY_ISSUE,
          severity: StockAlertSeverity.WARNING,
          dedupeKey: `quality:adjustment:${adjustment.id}`,
          message: `${item.name}: ${-change} ${item.unit} written off (${dto.reason}). ${dto.description}`,
        });
      }

      this.queueEvent(
        tx,
        InventoryEvents.ADJUSTMENT_RECORDED,
        this.adjustmentPayload(adjustment, item, false),
      );
      this.queueStockChanged(tx, farmId, item.id);
      return adjustment;
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // READ MODELS
  // ───────────────────────────────────────────────────────────────────────────

  async getCurrentStock(
    farmId: string,
    itemId: string,
  ): Promise<CurrentStockDto> {
    const item = await this.getItem(this.db, farmId, itemId);
    const stock = await this.db.findOne(CurrentStock, {
      where: { farmId, itemId },
    });
    return this.mapCurrentStock(item, stock);
  }

  /** All active items, including ones never purchased (shown as zero stock). */
  async getFarmInventory(
    farmId: string,
    category?: StockCategory,
  ): Promise<CurrentStockDto[]> {
    this.assertCategory(category);
    const items = await this.db.find(StockItem, {
      where: { farmId, isActive: true, ...(category ? { category } : {}) },
      order: { category: 'ASC', name: 'ASC' },
    });
    if (items.length === 0) return [];

    const stocks = await this.db.find(CurrentStock, {
      where: { farmId, itemId: In(items.map((i) => i.id)) },
    });
    const byItem = new Map(stocks.map((s) => [s.itemId, s]));
    return items.map((item) =>
      this.mapCurrentStock(item, byItem.get(item.id) ?? null),
    );
  }

  async getInventorySummary(farmId: string): Promise<StockStatusSummaryDto> {
    const inventory = await this.getFarmInventory(farmId);
    const today = todayISO();

    const lots = await this.db.find(StockLot, {
      where: {
        farmId,
        quantityRemaining: MoreThan(0),
        expiryDate: LessThanOrEqual(
          addDaysISO(today, SUMMARY_EXPIRY_WINDOW_DAYS),
        ),
      },
      relations: { item: true },
      order: { expiryDate: 'ASC' },
    });

    const count = (s: StockStatus) =>
      inventory.filter((i) => i.status === s).length;

    return {
      totalItems: inventory.length,
      adequateStock: count(StockStatus.ADEQUATE),
      lowStock: count(StockStatus.LOW),
      criticalStock: count(StockStatus.CRITICAL),
      excessStock: count(StockStatus.EXCESS),
      unknownStatus: count(StockStatus.UNKNOWN),
      totalStockValue: round2(
        inventory.reduce((sum, i) => sum + i.stockValue, 0),
      ),
      itemsNearingExpiry: lots
        .filter((lot) => lot.expiryDate !== null && lot.item.isActive)
        .map((lot) => ({
          itemId: lot.itemId,
          itemName: lot.item.name,
          lotId: lot.id,
          batchNumber: lot.batchNumber,
          expiryDate: lot.expiryDate as string,
          daysUntilExpiry: daysBetweenISO(today, lot.expiryDate as string),
          quantityRemaining: lot.quantityRemaining,
          unit: lot.item.unit,
        })),
      itemsNeedingReorder: inventory
        .filter(
          (i) =>
            i.status === StockStatus.LOW || i.status === StockStatus.CRITICAL,
        )
        .map((i) => ({
          itemId: i.itemId,
          itemName: i.itemName,
          currentStock: i.quantityOnHand,
          minLevel: i.minStockLevel,
          daysSupply: i.daysSupply,
          unit: i.unit,
        })),
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // HISTORY LISTS (adjustments, lots)
  // ───────────────────────────────────────────────────────────────────────────

  /** Adjustment history, newest first, with item name and the batches affected. */
  async getAdjustments(
    farmId: string,
    filters: AdjustmentFilters,
  ): Promise<StockAdjustmentDto[]> {
    const { itemId, reason, from, to } = filters;
    if (itemId && !isUUID(itemId)) {
      throw new BadRequestException('itemId must be a UUID');
    }
    if (
      reason &&
      !Object.values(StockAdjustmentReason).includes(
        reason as StockAdjustmentReason,
      )
    ) {
      throw new BadRequestException(`Unknown reason "${reason}"`);
    }
    this.assertDateParam(from, 'from');
    this.assertDateParam(to, 'to');
    if (from && to && from > to) {
      throw new BadRequestException('"from" must not be after "to"');
    }

    const qb = this.db
      .getRepository(StockAdjustment)
      .createQueryBuilder('adj')
      .innerJoinAndSelect('adj.item', 'item')
      .where('adj.farmId = :farmId', { farmId });
    if (itemId) qb.andWhere('adj.itemId = :itemId', { itemId });
    if (reason) qb.andWhere('adj.reason = :reason', { reason });
    if (from) qb.andWhere('adj.adjustmentDate >= :from', { from });
    if (to) qb.andWhere('adj.adjustmentDate <= :to', { to });

    const rows = await qb
      .orderBy('adj.adjustmentDate', 'DESC')
      .addOrderBy('adj.createdAt', 'DESC')
      .limit(this.clampLimit(filters.limit))
      .offset(Math.max(0, filters.offset))
      .getMany();

    const actorMap = await resolveUserReferences(
      this.db,
      rows.map((row) => row.recordedBy),
    );

    return rows.map((a) => ({
      id: a.id,
      farmId: a.farmId,
      itemId: a.itemId,
      itemName: a.item.name,
      category: a.item.category,
      unit: a.item.unit,
      adjustmentDate: a.adjustmentDate,
      reason: a.reason,
      quantityChange: a.quantityChange,
      countedQuantity: a.countedQuantity,
      totalCost: a.totalCost,
      description: a.description,
      allocations: a.allocations ?? [],
      recordedBy: a.recordedBy,
      recordedByActor: a.recordedBy
        ? (actorMap.get(a.recordedBy) ?? null)
        : null,
      createdAt: a.createdAt,
        financePostedAt: a.financePostedAt ?? null,

    }));
  }

  /**
   * Batches (lots) with supplier, expiry status and remaining value.
   * AVAILABLE/EXPIRED are ordered earliest-expiry-first, i.e. the order stock
   * will actually be used ("use this batch first"). DEPLETED is newest first.
   */
  async getLots(farmId: string, filters: LotFilters): Promise<StockLotDto[]> {
    const { itemId } = filters;
    if (itemId && !isUUID(itemId)) {
      throw new BadRequestException('itemId must be a UUID');
    }
    const status = (filters.status ??
      StockLotFilter.AVAILABLE) as StockLotFilter;
    if (!Object.values(StockLotFilter).includes(status)) {
      throw new BadRequestException(
        `status must be one of: ${Object.values(StockLotFilter).join(', ')}`,
      );
    }
    const today = todayISO();

    const qb = this.db
      .getRepository(StockLot)
      .createQueryBuilder('lot')
      .innerJoinAndSelect('lot.item', 'item')
      .leftJoinAndSelect('lot.purchase', 'purchase')
      .where('lot.farmId = :farmId', { farmId });
    if (itemId) qb.andWhere('lot.itemId = :itemId', { itemId });

    if (status === StockLotFilter.AVAILABLE) {
      qb.andWhere('lot.quantityRemaining > 0').andWhere(
        '(lot.expiryDate IS NULL OR lot.expiryDate >= :today)',
        { today },
      );
    } else if (status === StockLotFilter.EXPIRED) {
      qb.andWhere('lot.quantityRemaining > 0').andWhere(
        'lot.expiryDate IS NOT NULL AND lot.expiryDate < :today',
        { today },
      );
    } else if (status === StockLotFilter.DEPLETED) {
      qb.andWhere('lot.quantityRemaining <= 0');
    }

    if (status === StockLotFilter.DEPLETED || status === StockLotFilter.ALL) {
      qb.orderBy('lot.receivedDate', 'DESC').addOrderBy(
        'lot.createdAt',
        'DESC',
      );
    } else {
      qb.orderBy('lot.expiryDate', 'ASC', 'NULLS LAST')
        .addOrderBy('lot.receivedDate', 'ASC')
        .addOrderBy('lot.createdAt', 'ASC');
    }

    // Many-to-one joins only, so limit/offset cannot duplicate or drop rows.
    const lots = await qb
      .limit(this.clampLimit(filters.limit))
      .offset(Math.max(0, filters.offset))
      .getMany();

    return lots.map((lot) => {
      const daysUntilExpiry = lot.expiryDate
        ? daysBetweenISO(today, lot.expiryDate)
        : null;
      return {
        id: lot.id,
        farmId: lot.farmId,
        itemId: lot.itemId,
        itemName: lot.item.name,
        category: lot.item.category,
        unit: lot.item.unit,
        sourceType: lot.sourceType,
        purchaseId: lot.purchaseId,
        supplierName: lot.purchase?.supplierName ?? null,
        invoiceNumber: lot.purchase?.invoiceNumber ?? null,
        batchNumber: lot.batchNumber,
        receivedDate: lot.receivedDate,
        expiryDate: lot.expiryDate,
        daysUntilExpiry,
        isExpired: daysUntilExpiry !== null && daysUntilExpiry < 0,
        quantityReceived: lot.quantityReceived,
        quantityRemaining: lot.quantityRemaining,
        costPerBaseUnit: lot.costPerBaseUnit,
        remainingValue: round2(lot.quantityRemaining * lot.costPerBaseUnit),
        createdAt: lot.createdAt,
      };
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ALERTS
  // ───────────────────────────────────────────────────────────────────────────

  async getFarmAlerts(farmId: string): Promise<StockAlertDto[]> {
    const alerts = await this.db.find(StockAlert, {
      where: {
        farmId,
        alertStatus: In([
          StockAlertStatus.ACTIVE,
          StockAlertStatus.ACKNOWLEDGED,
        ]),
      },
      relations: { item: true },
      order: { severity: 'DESC', createdAt: 'DESC' },
    });
    return alerts.map((a) => this.mapAlert(a));
  }

  async acknowledgeAlert(
    farmId: string,
    userId: string,
    alertId: string,
  ): Promise<StockAlert> {
    const alert = await this.getAlert(farmId, alertId);
    if (alert.alertStatus === StockAlertStatus.RESOLVED) {
      throw new ConflictException('Alert is already resolved');
    }
    if (alert.alertStatus === StockAlertStatus.ACKNOWLEDGED) return alert;
    alert.alertStatus = StockAlertStatus.ACKNOWLEDGED;
    alert.acknowledgedAt = new Date();
    alert.acknowledgedBy = userId;
    return this.db.save(alert);
  }

  async resolveAlert(
    farmId: string,
    userId: string,
    alertId: string,
    notes?: string,
  ): Promise<StockAlert> {
    const alert = await this.getAlert(farmId, alertId);
    if (alert.alertStatus === StockAlertStatus.RESOLVED) return alert;
    alert.alertStatus = StockAlertStatus.RESOLVED;
    alert.resolvedAt = new Date();
    alert.resolutionNotes = notes
      ? `${notes} (by ${userId})`
      : `Resolved by ${userId}`;
    return this.db.save(alert);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // POST-COMMIT PROCESSING, SWEEP, FINANCE OUTBOX
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Emit the events queued on `manager`. Called automatically for transactions
   * this service opens; call it yourself AFTER committing an outer transaction.
   * A failing listener is logged and never breaks the caller.
   */
  async flushEvents(manager: EntityManager): Promise<void> {
    const events = this.pendingEvents.get(manager);
    if (!events || events.length === 0) return;
    this.pendingEvents.delete(manager);
    for (const event of events) {
      try {
        await this.eventEmitter.emitAsync(event.name, event.payload);
      } catch (err) {
        this.logger.error(
          `Listener failed for ${event.name}`,
          err instanceof Error ? err.stack : String(err),
        );
      }
    }
  }

  @OnEvent(InventoryEvents.STOCK_CHANGED, { async: true })
  async handleStockChanged(payload: StockChangedPayload): Promise<void> {
    try {
      await this.refreshStockAnalytics(payload.farmId, payload.itemId);
      await this.evaluateAlerts(payload.farmId, payload.itemId);
    } catch (err) {
      this.logger.error(
        `Stock refresh failed for item ${payload.itemId}`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }

  /**
   * Recomputes consumption averages, days of supply, status, stock value and
   * nearest expiry. Never touches quantityOnHand.
   */
  async refreshStockAnalytics(
    farmId: string,
    itemId: string,
  ): Promise<CurrentStock | null> {
    const [item, stock] = await Promise.all([
      this.db.findOne(StockItem, { where: { id: itemId, farmId } }),
      this.db.findOne(CurrentStock, { where: { farmId, itemId } }),
    ]);
    if (!item || !stock) return null;

    const today = todayISO();
    const itemAgeDays = Math.max(
      1,
      daysBetweenISO(item.createdAt.toISOString().slice(0, 10), today) + 1,
    );

    const [sum7, sum30] = await Promise.all([
      this.sumConsumption(farmId, itemId, addDaysISO(today, -6)),
      this.sumConsumption(farmId, itemId, addDaysISO(today, -29)),
    ]);
    const avg7 = sum7 > 0 ? sum7 / Math.min(7, itemAgeDays) : null;
    const avg30 = sum30 > 0 ? sum30 / Math.min(30, itemAgeDays) : null;

    const quantityOnHand = stock.quantityOnHand;
    const rate = avg7 ?? avg30;
    const daysSupply = rate && rate > 0 ? quantityOnHand / rate : null;
    const estimatedRunoutDate =
      daysSupply !== null && quantityOnHand > QTY_EPSILON
        ? addDaysISO(today, Math.floor(daysSupply))
        : null;

    const lots = await this.db.find(StockLot, {
      where: { farmId, itemId, quantityRemaining: MoreThan(0) },
      order: { expiryDate: 'ASC' },
    });
    const nearest = lots.find((l) => l.expiryDate !== null) ?? null;
    const stockValue = round2(
      lots.reduce((sum, l) => sum + l.quantityRemaining * l.costPerBaseUnit, 0),
    );

    const status = computeStockStatus({
      quantityOnHand,
      minStockLevel: item.minStockLevel,
      optimalStockDays: item.optimalStockDays,
      leadTimeDays: item.leadTimeDays,
      daysSupply,
    });

    const update = {
      stockValue,
      status,
      daysSupply,
      estimatedRunoutDate,
      nearestExpiryDate: nearest?.expiryDate ?? null,
      nearestExpiryBatchNumber: nearest?.batchNumber ?? null,
      avgDailyConsumption: avg7,
      avgDailyConsumption30Days: avg30,
      analyticsUpdatedAt: new Date(),
    };
    await this.db.update(CurrentStock, { id: stock.id }, update);
    return Object.assign(stock, update);
  }

  /**
   * Reconciles open alerts with the item's current condition: creates missing
   * ones, updates messages, and auto-resolves conditions that have cleared.
   * Never deletes. QUALITY_ISSUE alerts are left alone (they're event-driven).
   */
  async evaluateAlerts(farmId: string, itemId: string): Promise<void> {
    const [item, stock] = await Promise.all([
      this.db.findOne(StockItem, { where: { id: itemId, farmId } }),
      this.db.findOne(CurrentStock, { where: { farmId, itemId } }),
    ]);
    if (!item || !stock) return;

    const today = todayISO();
    const desired = new Map<string, DesiredAlert>();
    const qty = `${stock.quantityOnHand} ${item.unit}`;
    const wholeDays =
      stock.daysSupply !== null ? Math.floor(stock.daysSupply) : null;
    const days =
      wholeDays !== null
        ? `about ${wholeDays} day${wholeDays === 1 ? '' : 's'} of supply`
        : null;

    if (stock.status === StockStatus.CRITICAL) {
      const detail =
        stock.quantityOnHand <= QTY_EPSILON
          ? 'is out of stock'
          : `is critically low (${qty}${days ? `, ${days}` : ''})`;
      desired.set(StockAlertType.CRITICAL_STOCK, {
        alertType: StockAlertType.CRITICAL_STOCK,
        severity: StockAlertSeverity.CRITICAL,
        message: `${item.name} ${detail}. Reorder now.`,
        lotId: null,
      });
    } else if (stock.status === StockStatus.LOW) {
      desired.set(StockAlertType.LOW_STOCK, {
        alertType: StockAlertType.LOW_STOCK,
        severity: StockAlertSeverity.WARNING,
        message: `${item.name} is low (${qty}${days ? `, ${days}` : ''}). Plan to reorder.`,
        lotId: null,
      });
    } else if (stock.status === StockStatus.EXCESS) {
      desired.set(StockAlertType.OVERSTOCK, {
        alertType: StockAlertType.OVERSTOCK,
        severity: StockAlertSeverity.INFO,
        message: `${item.name} is well above target (${qty}${days ? `, ${days}` : ''}). Check storage and avoid over-buying.`,
        lotId: null,
      });
    }

    const lots = await this.db.find(StockLot, {
      where: { farmId, itemId, quantityRemaining: MoreThan(0) },
    });
    const warnDays =
      EXPIRY_WARNING_DAYS[item.category] ?? DEFAULT_EXPIRY_WARNING_DAYS;
    for (const lot of lots) {
      if (!lot.expiryDate) continue;
      const left = daysBetweenISO(today, lot.expiryDate);
      const batch = lot.batchNumber ? ` (batch ${lot.batchNumber})` : '';
      if (left < 0) {
        desired.set(`${StockAlertType.EXPIRED}:${lot.id}`, {
          alertType: StockAlertType.EXPIRED,
          severity: StockAlertSeverity.CRITICAL,
          message: `${item.name}${batch}: ${lot.quantityRemaining} ${item.unit} expired on ${lot.expiryDate}. Do not use; record an expired write-off.`,
          lotId: lot.id,
        });
      } else if (left <= warnDays) {
        desired.set(`${StockAlertType.EXPIRY_WARNING}:${lot.id}`, {
          alertType: StockAlertType.EXPIRY_WARNING,
          severity: StockAlertSeverity.WARNING,
          message: `${item.name}${batch}: ${lot.quantityRemaining} ${item.unit} expires in ${left} day${left === 1 ? '' : 's'} (${lot.expiryDate}).`,
          lotId: lot.id,
        });
      }
    }

    const open = await this.db.find(StockAlert, {
      where: {
        farmId,
        itemId,
        alertType: In(MANAGED_ALERT_TYPES),
        alertStatus: Not(StockAlertStatus.RESOLVED),
      },
    });
    const openByKey = new Map<string, StockAlert>();
    for (const alert of open) {
      if (alert.dedupeKey) openByKey.set(alert.dedupeKey, alert);
      else await this.autoResolve(alert, 'Superseded by the new alert engine');
    }

    for (const [key, want] of desired) {
      const current = openByKey.get(key);
      if (!current) {
        const created = await this.createAlertIfAbsent(this.db, {
          farmId,
          itemId,
          lotId: want.lotId,
          alertType: want.alertType,
          severity: want.severity,
          dedupeKey: key,
          message: want.message,
        });
        if (created && created.severity !== StockAlertSeverity.INFO) {
          await this.publishAlertRaised(created, item.name);
        }
      } else {
        const message = truncate(want.message, 300);
        if (current.message !== message || current.severity !== want.severity) {
          current.message = message;
          current.severity = want.severity;
          await this.db.save(current);
        }
      }
    }

    for (const [key, alert] of openByKey) {
      if (!desired.has(key)) {
        await this.autoResolve(alert, 'Auto-resolved: condition cleared');
      }
    }
  }

  /**
   * Run daily from the shared scheduler module (inside its advisory lock +
   * JobRunLog wrapper). Time-based conditions (expiry, days of supply) change
   * without any stock movement, so they must be re-evaluated on a schedule.
   */
  async runDailySweep(): Promise<{
    itemsProcessed: number;
    itemsFailed: number;
    balancesCorrected: number;
    financeReplayed: number;
  }> {
    const pageSize = 200;
    let offset = 0;
    let itemsProcessed = 0;
    let itemsFailed = 0;
    let balancesCorrected = 0;

    for (;;) {
      const batch = await this.db.find(CurrentStock, {
        select: { id: true, farmId: true, itemId: true },
        order: { id: 'ASC' },
        take: pageSize,
        skip: offset,
      });
      if (batch.length === 0) break;
      offset += batch.length;

      for (const { farmId, itemId } of batch) {
        try {
          if (await this.reconcileBalance(farmId, itemId))
            balancesCorrected += 1;
          await this.refreshStockAnalytics(farmId, itemId);
          await this.evaluateAlerts(farmId, itemId);
          itemsProcessed += 1;
        } catch (err) {
          itemsFailed += 1;
          this.logger.error(
            `Sweep failed for item ${itemId}`,
            err instanceof Error ? err.stack : String(err),
          );
        }
      }
    }

    const financeReplayed = await this.republishPendingFinanceEvents();
    return { itemsProcessed, itemsFailed, balancesCorrected, financeReplayed };
  }

  /**
   * Safety net: CurrentStock.quantityOnHand must equal SUM(lot.quantityRemaining).
   * Returns true if drift was found and corrected (it is logged loudly).
   */
  async reconcileBalance(farmId: string, itemId: string): Promise<boolean> {
    return this.withTransaction(undefined, async (tx) => {
      const stock = await this.lockCurrentStock(tx, farmId, itemId);
      const row = await tx
        .getRepository(StockLot)
        .createQueryBuilder('lot')
        .select('COALESCE(SUM(lot.quantityRemaining), 0)', 'total')
        .where('lot.farmId = :farmId AND lot.itemId = :itemId', {
          farmId,
          itemId,
        })
        .getRawOne<{ total: string }>();
      const lotTotal = round3(parseFloat(row?.total ?? '0'));
      if (Math.abs(lotTotal - stock.quantityOnHand) <= QTY_EPSILON)
        return false;

      this.logger.warn(
        `Stock drift on item ${itemId}: balance ${stock.quantityOnHand}, lots ${lotTotal}. Correcting.`,
      );
      stock.quantityOnHand = lotTotal;
      stock.lastUpdated = new Date();
      await tx.save(stock);
      return true;
    });
  }

  /** Called by the Finance listener after it has created/reversed the cost entry. */
  async acknowledgeFinance(kind: FinanceAckKind, id: string): Promise<void> {
    const now = new Date();
    if (kind === 'consumption_posted') {
      await this.db.update(StockConsumption, { id }, { financePostedAt: now });
    } else if (kind === 'consumption_reversed') {
      await this.db.update(
        StockConsumption,
        { id },
        { financeReversedAt: now },
      );
    } else if (kind === 'purchase_posted') {
      await this.db.update(StockPurchase, { id }, { financePostedAt: now });
    } else if (kind === 'purchase_reversed') {
      await this.db.update(StockPurchase, { id }, { financeReversedAt: now });
    } else {
      await this.db.update(StockAdjustment, { id }, { financePostedAt: now });
    }
  }

  /** Re-emits Finance events that were never acknowledged. Finance must be idempotent by id. */
  async republishPendingFinanceEvents(): Promise<number> {
    const cutoff = new Date(Date.now() - FINANCE_REPLAY_AFTER_MINUTES * 60_000);
    let replayed = 0;

    const unposted = await this.db.find(StockConsumption, {
      where: {
        financePostedAt: IsNull(),
        voidedAt: IsNull(),
        totalCost: MoreThan(0),
        createdAt: LessThan(cutoff),
      },
      relations: { item: true },
      order: { createdAt: 'ASC' },
      take: 200,
    });
    for (const c of unposted) {
      await this.emitSafely(
        InventoryEvents.CONSUMPTION_RECORDED,
        this.consumptionRecordedPayload(c, c.item, true),
      );
      replayed += 1;
    }

    const unreversed = await this.db.find(StockConsumption, {
      where: {
        voidedAt: LessThan(cutoff),
        financePostedAt: Not(IsNull()),
        financeReversedAt: IsNull(),
      },
      take: 200,
    });
    for (const c of unreversed) {
      await this.emitSafely(
        InventoryEvents.CONSUMPTION_VOIDED,
        this.consumptionVoidedPayload(c, true),
      );
      replayed += 1;
    }

    // Purchases used to have no replay: a failed Finance posting was only
    // logged and the payable (and any payment) never appeared. Finance is
    // idempotent per purchase id, and the payment's clientRequestId is the
    // purchase id, so re-sending is safe.
    const unpostedPurchases = await this.db.find(StockPurchase, {
      where: {
        financePostedAt: IsNull(),
        voidedAt: IsNull(),
        totalCost: MoreThan(0),
        createdAt: LessThan(cutoff),
      },
      relations: { item: true },
      order: { createdAt: 'ASC' },
      take: 200,
    });
    for (const p of unpostedPurchases) {
      const lot = await this.db.findOne(StockLot, {
        where: { purchaseId: p.id },
      });
      if (!lot) continue;
      await this.emitSafely(
        InventoryEvents.PURCHASE_RECORDED,
        this.purchaseRecordedPayload(p, p.item, lot.id),
      );
      replayed += 1;
    }

    const unreversedPurchases = await this.db.find(StockPurchase, {
      where: {
        voidedAt: LessThan(cutoff),
        financePostedAt: Not(IsNull()),
        financeReversedAt: IsNull(),
      },
      take: 200,
    });
    for (const p of unreversedPurchases) {
      const payload: PurchaseVoidedPayload = {
        purchaseId: p.id,
        farmId: p.farmId,
        itemId: p.itemId,
        totalCost: p.totalCost,
        reason: p.voidReason ?? 'Purchase voided',
      };
      await this.emitSafely(InventoryEvents.PURCHASE_VOIDED, payload);
      replayed += 1;
    }

    const writeOffs = await this.db.find(StockAdjustment, {
      where: {
        financePostedAt: IsNull(),
        quantityChange: LessThan(0),
        totalCost: MoreThan(0),
        createdAt: LessThan(cutoff),
      },
      relations: { item: true },
      order: { createdAt: 'ASC' },
      take: 200,
    });
    for (const a of writeOffs) {
      await this.emitSafely(
        InventoryEvents.ADJUSTMENT_RECORDED,
        this.adjustmentPayload(a, a.item, true),
      );
      replayed += 1;
    }

    return replayed;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CORE: CONSUME / ALLOCATE / VOID (all expect to run inside a transaction)
  // ───────────────────────────────────────────────────────────────────────────

  private async consume(
    tx: EntityManager,
    input: ConsumeInput,
  ): Promise<StockConsumption> {
    const quantity = round3(input.quantity);
    if (!(quantity > 0)) {
      throw new BadRequestException('Quantity must be greater than zero');
    }
    const consumptionDate = toDateOnly(input.consumptionDate);
    this.assertNotFuture(consumptionDate, 'Consumption date');

    const sourceType = input.sourceType ?? StockConsumptionSource.MANUAL;
    const item = await this.getActiveItem(tx, input.farmId, input.itemId);
    const stock = await this.lockCurrentStock(tx, input.farmId, item.id);

    const { allocations, totalCost } = await this.allocateFromLots(tx, {
      farmId: input.farmId,
      item,
      quantity,
      asOfDate: consumptionDate,
      mode: 'usable',
    });

    let consumption: StockConsumption;
    try {
      consumption = await tx.save(
        tx.create(StockConsumption, {
          farmId: input.farmId,
          itemId: item.id,
          consumptionDate,
          quantity,
          totalCost,
          allocations,
          flockId: input.flockId ?? null,
          sourceType,
          sourceId: input.sourceId ?? null,
          consumptionReason: input.reason ?? null,
          notes: input.notes ?? null,
          recordedBy: input.userId,
        }),
      );
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException(
          'Stock has already been deducted for this record. Use the sync operation to change it.',
        );
      }
      throw err;
    }

    stock.quantityOnHand = round3(stock.quantityOnHand - quantity);
    stock.lastUpdated = new Date();
    await tx.save(stock);

    this.queueEvent(
      tx,
      InventoryEvents.CONSUMPTION_RECORDED,
      this.consumptionRecordedPayload(consumption, item, false),
    );
    this.queueStockChanged(tx, input.farmId, item.id);
    return consumption;
  }

  /**
   * Takes `quantity` from the item's lots: earliest expiry first (no expiry
   * last), then oldest received. Caller must already hold the CurrentStock lock.
   *  - usable:  skips lots that are expired as of asOfDate
   *  - expired: only lots that are expired (for EXPIRED write-offs)
   *  - any:     everything
   */
  private async allocateFromLots(
    tx: EntityManager,
    args: {
      farmId: string;
      item: StockItem;
      quantity: number;
      asOfDate: string;
      mode: AllocationMode;
    },
  ): Promise<{ allocations: LotAllocation[]; totalCost: number }> {
    const { farmId, item, quantity, asOfDate, mode } = args;

    const qb = tx
      .getRepository(StockLot)
      .createQueryBuilder('lot')
      .where('lot.farmId = :farmId AND lot.itemId = :itemId', {
        farmId,
        itemId: item.id,
      })
      .andWhere('lot.quantityRemaining > 0');
    if (mode === 'usable') {
      qb.andWhere('(lot.expiryDate IS NULL OR lot.expiryDate >= :asOfDate)', {
        asOfDate,
      });
    } else if (mode === 'expired') {
      qb.andWhere('lot.expiryDate IS NOT NULL AND lot.expiryDate < :asOfDate', {
        asOfDate,
      });
    }
    const lots = await qb
      .orderBy('lot.expiryDate', 'ASC', 'NULLS LAST')
      .addOrderBy('lot.receivedDate', 'ASC')
      .addOrderBy('lot.createdAt', 'ASC')
      .getMany();

    let remaining = quantity;
    let cost = 0;
    const allocations: LotAllocation[] = [];
    const touched: StockLot[] = [];

    for (const lot of lots) {
      if (remaining <= QTY_EPSILON) break;
      const take = round3(Math.min(remaining, lot.quantityRemaining));
      lot.quantityRemaining = round3(lot.quantityRemaining - take);
      remaining = round3(remaining - take);
      cost += take * lot.costPerBaseUnit;
      allocations.push({
        lotId: lot.id,
        batchNumber: lot.batchNumber,
        expiryDate: lot.expiryDate,
        quantity: take,
        costPerBaseUnit: lot.costPerBaseUnit,
      });
      touched.push(lot);
    }

    if (remaining > QTY_EPSILON) {
      const available = round3(quantity - remaining);
      if (mode === 'expired') {
        throw new BadRequestException(
          `Only ${available} ${item.unit} of ${item.name} is expired; cannot write off ${quantity} as expired.`,
        );
      }
      throw new BadRequestException(
        `Insufficient ${mode === 'usable' ? 'usable ' : ''}stock for ${item.name}: ${available} ${item.unit} available${
          mode === 'usable' ? ' (expired batches are excluded)' : ''
        }, ${quantity} requested.`,
      );
    }

    await tx.save(touched);
    return { allocations, totalCost: round2(cost) };
  }

  /** Restores stock to the exact lots and marks the consumption voided. Caller holds the lock. */
  private async applyConsumptionVoid(
    tx: EntityManager,
    stock: CurrentStock,
    consumption: StockConsumption,
    userId: string | null,
    reason: string,
  ): Promise<void> {
    let restored = 0;
    if (consumption.allocations.length > 0) {
      const lots = await tx.find(StockLot, {
        where: { id: In(consumption.allocations.map((a) => a.lotId)) },
      });
      const byId = new Map(lots.map((l) => [l.id, l]));
      for (const allocation of consumption.allocations) {
        const lot = byId.get(allocation.lotId);
        if (!lot) {
          this.logger.warn(
            `Lot ${allocation.lotId} missing while voiding ${consumption.id}`,
          );
          continue;
        }
        const next = round3(
          Math.min(
            lot.quantityReceived,
            lot.quantityRemaining + allocation.quantity,
          ),
        );
        restored = round3(restored + (next - lot.quantityRemaining));
        lot.quantityRemaining = next;
      }
      await tx.save(lots);
    }

    stock.quantityOnHand = round3(stock.quantityOnHand + restored);
    stock.lastUpdated = new Date();
    await tx.save(stock);

    consumption.voidedAt = new Date();
    consumption.voidedBy = userId;
    consumption.voidReason = reason;
    await tx.save(consumption);

    this.queueEvent(
      tx,
      InventoryEvents.CONSUMPTION_VOIDED,
      this.consumptionVoidedPayload(consumption, false),
    );
    this.queueStockChanged(tx, consumption.farmId, consumption.itemId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // INTERNAL HELPERS
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Ensures the (farm, item) CurrentStock row exists, then locks it
   * (SELECT ... FOR UPDATE). Every stock mutation takes this lock FIRST, so
   * writers to the same item are serialised and lock order can't deadlock.
   * INSERT ... ON CONFLICT DO NOTHING makes first-use creation race-free.
   */
  private async lockCurrentStock(
    tx: EntityManager,
    farmId: string,
    itemId: string,
  ): Promise<CurrentStock> {
    await tx
      .createQueryBuilder()
      .insert()
      .into(CurrentStock)
      .values({
        farmId,
        itemId,
        quantityOnHand: 0,
        stockValue: 0,
        lastUpdated: new Date(),
      })
      .orIgnore()
      .execute();

    return tx
      .getRepository(CurrentStock)
      .createQueryBuilder('cs')
      .setLock('pessimistic_write')
      .where('cs.farmId = :farmId AND cs.itemId = :itemId', { farmId, itemId })
      .getOneOrFail();
  }

  /**
   * Runs `work` in a transaction. If the caller passes its own manager, the
   * caller owns commit and must call flushEvents(manager) after committing.
   */
  private async withTransaction<T>(
    manager: EntityManager | undefined,
    work: (tx: EntityManager) => Promise<T>,
  ): Promise<T> {
    if (manager) return work(manager);

    let tx!: EntityManager;
    const result = await this.dataSource.transaction(async (m) => {
      tx = m;
      return work(m);
    });
    await this.flushEvents(tx);
    return result;
  }

  private queueEvent(tx: EntityManager, name: string, payload: object): void {
    const queue = this.pendingEvents.get(tx) ?? [];
    queue.push({ name, payload });
    this.pendingEvents.set(tx, queue);
  }

  private queueStockChanged(
    tx: EntityManager,
    farmId: string,
    itemId: string,
  ): void {
    const queue = this.pendingEvents.get(tx) ?? [];
    const already = queue.some((e) => {
      const p = e.payload as Partial<StockChangedPayload>;
      return (
        e.name === InventoryEvents.STOCK_CHANGED &&
        p.farmId === farmId &&
        p.itemId === itemId
      );
    });
    if (!already) {
      const payload: StockChangedPayload = { farmId, itemId };
      queue.push({ name: InventoryEvents.STOCK_CHANGED, payload });
      this.pendingEvents.set(tx, queue);
    }
  }

  private async emitSafely(name: string, payload: object): Promise<void> {
    try {
      await this.eventEmitter.emitAsync(name, payload);
    } catch (err) {
      this.logger.error(
        `Listener failed for ${name}`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }

  private async getItem(
    db: EntityManager,
    farmId: string,
    itemId: string,
  ): Promise<StockItem> {
    const item = await db.findOne(StockItem, { where: { id: itemId, farmId } });
    if (!item) throw new NotFoundException('Stock item not found');
    return item;
  }

  private async getActiveItem(
    db: EntityManager,
    farmId: string,
    itemId: string,
  ): Promise<StockItem> {
    const item = await this.getItem(db, farmId, itemId);
    if (!item.isActive) throw new BadRequestException('Stock item is inactive');
    return item;
  }

  private async getAlert(farmId: string, alertId: string): Promise<StockAlert> {
    const alert = await this.db.findOne(StockAlert, {
      where: { id: alertId, farmId },
    });
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  /** Returns the tracking-units-per-purchase-unit factor, validating the unit setup. */
  private resolveUnitFactor(
    unit: StockUnit,
    purchaseUnit: StockUnit | null,
    explicitFactor: number | null,
  ): number {
    if (!purchaseUnit || purchaseUnit === unit) {
      if (explicitFactor !== null && explicitFactor !== 1) {
        throw new BadRequestException(
          'unitsPerPurchaseUnit must be 1 when the purchase unit equals the tracking unit',
        );
      }
      return 1;
    }
    if (explicitFactor === null || !(explicitFactor > 0)) {
      throw new BadRequestException(
        `unitsPerPurchaseUnit is required when buying in ${purchaseUnit} but tracking in ${unit} (e.g. 70 for a 70 kg bag)`,
      );
    }
    return explicitFactor;
  }

  private assertNotFuture(dateISO: string, label: string): void {
    // One day of tolerance for clients in a different timezone.
    if (dateISO > addDaysISO(todayISO(), 1)) {
      throw new BadRequestException(`${label} cannot be in the future`);
    }
  }

  private assertCategory(category?: string): void {
    if (
      category &&
      !Object.values(StockCategory).includes(category as StockCategory)
    ) {
      throw new BadRequestException(`Unknown category "${category}"`);
    }
  }

  private assertDateParam(value: string | undefined, name: string): void {
    if (value !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(
        `${name} must be a date in YYYY-MM-DD format`,
      );
    }
  }

  private clampLimit(limit: number): number {
    return Math.min(Math.max(Number.isFinite(limit) ? limit : 50, 1), 200);
  }

  private rethrowDuplicateName(err: unknown): never {
    if (isUniqueViolation(err)) {
      throw new ConflictException(
        'An active stock item with this name already exists',
      );
    }
    throw err;
  }

  private async sumConsumption(
    farmId: string,
    itemId: string,
    sinceISO: string,
  ): Promise<number> {
    const row = await this.db
      .getRepository(StockConsumption)
      .createQueryBuilder('c')
      .select('COALESCE(SUM(c.quantity), 0)', 'total')
      .where('c.farmId = :farmId AND c.itemId = :itemId', { farmId, itemId })
      .andWhere('c.voidedAt IS NULL')
      .andWhere('c.consumptionDate >= :sinceISO', { sinceISO })
      .getRawOne<{ total: string }>();
    return parseFloat(row?.total ?? '0');
  }

  private async createAlertIfAbsent(
    db: EntityManager,
    a: {
      farmId: string;
      itemId: string;
      lotId: string | null;
      alertType: StockAlertType;
      severity: StockAlertSeverity;
      dedupeKey: string;
      message: string;
    },
  ): Promise<StockAlert | null> {
    const existing = await db.findOne(StockAlert, {
      where: {
        farmId: a.farmId,
        itemId: a.itemId,
        dedupeKey: a.dedupeKey,
        alertStatus: Not(StockAlertStatus.RESOLVED),
      },
    });
    if (existing) return null;
    try {
      return await db.save(
        db.create(StockAlert, {
          farmId: a.farmId,
          itemId: a.itemId,
          lotId: a.lotId,
          alertType: a.alertType,
          severity: a.severity,
          dedupeKey: a.dedupeKey,
          message: truncate(a.message, 300),
          alertStatus: StockAlertStatus.ACTIVE,
        }),
      );
    } catch (err) {
      // Lost a race with a concurrent evaluation: the unique index did its job.
      if (isUniqueViolation(err)) return null;
      throw err;
    }
  }

  private async autoResolve(alert: StockAlert, note: string): Promise<void> {
    alert.alertStatus = StockAlertStatus.RESOLVED;
    alert.resolvedAt = new Date();
    alert.resolutionNotes = note;
    await this.db.save(alert);
  }

  private async publishAlertRaised(
    alert: StockAlert,
    itemName: string,
  ): Promise<void> {
    const payload: AlertRaisedPayload = {
      alertId: alert.id,
      farmId: alert.farmId,
      itemId: alert.itemId,
      itemName,
      alertType: alert.alertType,
      severity: alert.severity,
      message: alert.message,
    };
    await this.emitSafely(InventoryEvents.ALERT_RAISED, payload);
  }

  /**
   * Built from the stored purchase, so the first send and any replay say the
   * same thing — including the payment and due date Finance needs.
   */
  private purchaseRecordedPayload(
    p: StockPurchase,
    item: Pick<StockItem, 'id' | 'name' | 'category' | 'unit'>,
    lotId: string,
  ): PurchaseRecordedPayload {
    const paid =
      p.paidAmount !== null && p.paidAmount > 0 && p.paymentMethod
        ? {
            amount: p.paidAmount,
            method: p.paymentMethod,
            reference: p.paymentReference,
            paidDate: p.paidDate ?? p.purchaseDate,
          }
        : null;
    return {
      purchaseId: p.id,
      lotId,
      farmId: p.farmId,
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      quantity: p.quantity,
      baseQuantity: p.baseQuantity,
      unit: item.unit,
      totalCost: p.totalCost,
      supplier: p.supplierName,
      invoiceNumber: p.invoiceNumber,
      purchaseDate: p.purchaseDate,
      batchNumber: p.batchNumber,
      dueDate: p.dueDate,
      payment: paid,
    };
  }

  private consumptionRecordedPayload(
    c: StockConsumption,
    item: StockItem,
    replay: boolean,
  ): ConsumptionRecordedPayload {
    return {
      consumptionId: c.id,
      farmId: c.farmId,
      itemId: c.itemId,
      itemName: item.name,
      category: item.category,
      quantity: c.quantity,
      unit: item.unit,
      totalCost: c.totalCost,
      consumptionDate: c.consumptionDate,
      flockId: c.flockId,
      sourceType: c.sourceType,
      sourceId: c.sourceId,
      allocations: c.allocations,
      replay,
    };
  }

  private consumptionVoidedPayload(
    c: StockConsumption,
    replay: boolean,
  ): ConsumptionVoidedPayload {
    return {
      consumptionId: c.id,
      farmId: c.farmId,
      itemId: c.itemId,
      totalCost: c.totalCost,
      flockId: c.flockId,
      sourceType: c.sourceType,
      sourceId: c.sourceId,
      wasFinancePosted: c.financePostedAt !== null,
      replay,
    };
  }

  private adjustmentPayload(
    a: StockAdjustment,
    item: StockItem,
    replay: boolean,
  ): AdjustmentRecordedPayload {
    return {
      adjustmentId: a.id,
      farmId: a.farmId,
      itemId: a.itemId,
      itemName: item.name,
      category: item.category,
      reason: a.reason,
      quantityChange: a.quantityChange,
      unit: item.unit,
      totalCost: a.totalCost,
      adjustmentDate: a.adjustmentDate,
      replay,
    };
  }

  private mapCurrentStock(
    item: StockItem,
    stock: CurrentStock | null,
  ): CurrentStockDto {
    const quantityOnHand = stock?.quantityOnHand ?? 0;
    return {
      id: stock?.id ?? null,
      farmId: item.farmId,
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      unit: item.unit,
      purchaseUnit: item.purchaseUnit,
      unitsPerPurchaseUnit: item.unitsPerPurchaseUnit,
      quantityOnHand,
      quantityInPurchaseUnits: round3(
        quantityOnHand / item.unitsPerPurchaseUnit,
      ),
      stockValue: stock?.stockValue ?? 0,
      lastUpdated: stock?.lastUpdated ?? null,
      daysSupply: stock?.daysSupply ?? null,
      estimatedRunoutDate: stock?.estimatedRunoutDate ?? null,
      status: stock?.status ?? StockStatus.UNKNOWN,
      nearestExpiryDate: stock?.nearestExpiryDate ?? null,
      nearestExpiryBatchNumber: stock?.nearestExpiryBatchNumber ?? null,
      avgDailyConsumption: stock?.avgDailyConsumption ?? null,
      avgDailyConsumption30Days: stock?.avgDailyConsumption30Days ?? null,
      minStockLevel: item.minStockLevel,
      optimalStockDays: item.optimalStockDays,
      leadTimeDays: item.leadTimeDays,
      isActive: item.isActive,
    };
  }

  private mapAlert(
    alert: StockAlert,
    actorMap: Map<string, UserReferenceDto> = new Map(),
  ): StockAlertDto {
    return {
      id: alert.id,
      farmId: alert.farmId,
      itemId: alert.itemId,
      itemName: alert.item.name,
      lotId: alert.lotId,
      alertType: alert.alertType,
      message: alert.message,
      details: alert.details,
      severity: alert.severity,
      alertStatus: alert.alertStatus,
      acknowledgedAt: alert.acknowledgedAt,
      acknowledgedBy: alert.acknowledgedBy,
      acknowledgedByActor: alert.acknowledgedBy
        ? (actorMap.get(alert.acknowledgedBy) ?? null)
        : null,
      resolvedAt: alert.resolvedAt,
      resolutionNotes: alert.resolutionNotes,
      createdAt: alert.createdAt,
    };
  }
}
