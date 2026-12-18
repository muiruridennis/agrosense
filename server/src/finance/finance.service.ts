import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DataSource,
  EntityManager,
  FindOptionsWhere,
  Repository,
} from 'typeorm';

import {
  CreateLedgerDto,
  CreateRevenueEntryDto,
  RecordPaymentDto,
  UpdateFinanceSettingsDto,
  UpdateLedgerDto,
  UpsertBudgetDto,
} from './dtos/finance.dto';
import {
  BudgetLine,
  CostEntry,
  FinanceAuditLog,
  FinancePayment,
  FinanceSettings,
  RevenueEntry,
} from './entities';
import { CostCategory } from './enums/cost-category.enum';
import { RevenueCategory } from './enums/revenue-category.enum';
import {
  CostEntryType,
  EntrySource,
  FinanceUnit,
  PaymentDirection,
  PaymentMethod,
  PaymentStatus,
} from './enums/finance.enums';
import { AcknowledgementsService } from '../sales/acknowledgements/acknowledgements.service';
import { BuyersService } from '../sales/buyers/buyers.service';
import { FlockGateway } from './integrations/flock.gateway';
import { WithdrawalGateway } from './integrations/withdrawal.gateway';
import {
  assertPeriod,
  checkedDate,
  isUniqueViolation,
  parseBoolParam,
  parseEnumParam,
  parseIntParam,
  parseUuidParam,
  round2,
  round4,
  todayISO,
  addDaysISO,
} from './utils/finance.utils';
import { resolveUserReferences } from '../common/utils/user-reference.util';
import { UserReferenceDto } from '../common/dto/user-reference.dto';
import { SaleStatus } from '../sales/enums/sale.enums';
import { SalesService } from '../sales/sales.service';
import type { SaleChangedPayload } from '../sales/events/sale.events';
import {
  mapSaleToEntryFields,
  toPaymentMethod,
} from './integrations/sale-mapping';
import { Buyer } from '../sales/entities';

export type EntryKind = 'cost' | 'revenue';

/**
 * What applySaleChanged did with one SaleChanged event:
 *  applied   the ledger now matches this revision
 *  stale     an equal or newer revision was already applied; nothing done
 *  skipped   a sale voided before it was ever mirrored; nothing to void
 *  conflict  applying it would break a money rule (see the audit log)
 */
export type SaleSyncResult = 'applied' | 'stale' | 'skipped' | 'conflict';
export type LedgerEntry = CostEntry | RevenueEntry;
export type EntryView = LedgerEntry & {
  recordedByActor: UserReferenceDto | null;
  updatedByActor: UserReferenceDto | null;
  voidedByActor: UserReferenceDto | null;
  /** KES still to be paid (0 for voided entries and non-cash stock usage). */
  outstanding: number;
  /** null for stock usage (non-cash) entries. */
  paymentStatus: PaymentStatus | null;
};

export interface EntryFilters {
  from?: string;
  to?: string;
  category?: string;
  flockId?: string;
  counterparty?: string;
  /** Revenue only. */
  buyerId?: string;
  paymentStatus?: PaymentStatus;
  entryType?: CostEntryType;
  source?: EntrySource;
  includeVoided: boolean;
  limit: number;
  offset: number;
}

export interface PaymentFilters {
  from?: string;
  to?: string;
  method?: PaymentMethod;
  direction?: PaymentDirection;
  entryId?: string;
  includeVoided: boolean;
  limit: number;
  offset: number;
}

export interface SystemCostInput {
  farmId: string;
  entryType: CostEntryType.STOCK_PURCHASE | CostEntryType.STOCK_USAGE;
  category: CostCategory;
  description: string;
  entryDate: string;
  quantity: number | null;
  unit: FinanceUnit | null;
  totalAmount: number;
  counterparty?: string | null;
  documentNumber?: string | null;
  dueDate?: string | null;
  relatedFlockId?: string | null;
  relatedInventoryItemId?: string | null;
  sourceType: EntrySource;
  sourceId: string;
}

interface PaymentInput {
  userId: string | null;
  amount: number;
  paidDate: string;
  method: PaymentMethod;
  reference?: string | null;
  notes?: string | null;
  clientRequestId?: string | null;
}

/**
 * Money rules enforced here:
 *  - totals are computed/validated by the server (never trusted from a client);
 *  - amounts are KES, 2 decimals; dates are farm-local YYYY-MM-DD strings;
 *  - entries and payments are never deleted, only voided (with a reason);
 *  - paying an entry takes a row lock, so concurrent payments cannot overpay;
 *  - edits and voids are written to the audit log in the same transaction;
 *  - entries created from inventory are changed in inventory, not here.
 */
@Injectable()
export class FinanceService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly flocks: FlockGateway,
    private readonly buyers: BuyersService,
    private readonly withdrawals: WithdrawalGateway,
    private readonly acks: AcknowledgementsService,
    private readonly sales: SalesService,
  ) {}

  private get db(): EntityManager {
    return this.dataSource.manager;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ENTRIES (costs and revenue)
  // ───────────────────────────────────────────────────────────────────────────

  async createEntry(
    kind: EntryKind,
    farmId: string,
    userId: string,
    dto: CreateLedgerDto,
  ): Promise<EntryView> {
    const replay = await this.findByClientRequest(
      kind,
      farmId,
      dto.clientRequestId,
    );
    if (replay) return this.view(kind, replay);

    const entryDate = checkedDate(dto.entryDate, 'entryDate');
    this.assertNotFuture(entryDate, 'Entry date');
    const dueDate = dto.dueDate ? checkedDate(dto.dueDate, 'dueDate') : null;
    if (dueDate && dueDate < entryDate) {
      throw new BadRequestException('dueDate cannot be before entryDate');
    }
    if (dto.relatedFlockId)
      await this.flocks.assertFlockInFarm(dto.relatedFlockId, farmId);
    const amounts = this.resolveAmounts({
      quantity: dto.quantity,
      unitPrice: dto.unitPrice,
      total: dto.totalAmount,
    });

    // Sales only: food-safety block, buyer lookup, and the credit-sale rules.
    let buyer: Buyer | null = null;
    if (kind === 'revenue') {
      const sale = dto as CreateRevenueEntryDto;
      if (sale.relatedFlockId) {
        await this.withdrawals.assertSellable(
          farmId,
          sale.relatedFlockId,
          sale.category,
          entryDate,
        );
      }
      buyer = sale.buyerId
        ? await this.buyers.getActive(farmId, sale.buyerId)
        : null;

      // Credit sale = not fully paid at the time of sale. It must say who
      // owes the money and when it is due, or it cannot be chased later.
      const paidNow = dto.payment
        ? round2(dto.payment.amount ?? amounts.total)
        : 0;
      if (paidNow + 0.001 < amounts.total) {
        if (!buyer) {
          throw new BadRequestException(
            'A credit sale needs a buyer. Pick or add the buyer, or record the full payment now.',
          );
        }
        if (!dueDate) {
          throw new BadRequestException(
            'A credit sale needs a due date so the debt can be tracked.',
          );
        }
      }
    }

    try {
      const id = await this.dataSource.transaction(async (tx) => {
        const common = {
          farmId,
          description: dto.description.trim(),
          entryDate,
          quantity: amounts.quantity,
          unit: dto.unit ?? null,
          unitPrice: amounts.unitPrice,
          totalAmount: amounts.total,
          amountPaid: 0,
          dueDate,
          relatedFlockId: dto.relatedFlockId ?? null,
          counterparty: buyer?.name ?? (dto.counterparty?.trim() || null),
          documentNumber: dto.documentNumber?.trim() || null,
          sourceType: EntrySource.MANUAL,
          sourceId: null,
          clientRequestId: dto.clientRequestId ?? null,
          notes: dto.notes ?? null,
          recordedBy: userId,
        };
        const entry: LedgerEntry =
          kind === 'cost'
            ? await tx.save(
                tx.create(CostEntry, {
                  ...common,
                  category: dto.category as CostCategory,
                  entryType: CostEntryType.EXPENSE,
                  relatedInventoryItemId: null,
                }),
              )
            : await tx.save(
                tx.create(RevenueEntry, {
                  ...common,
                  category: dto.category as RevenueCategory,
                  buyerId: buyer?.id ?? null,
                }),
              );

        if (dto.payment) {
          await this.payAgainst(tx, kind, entry, {
            userId,
            amount: dto.payment.amount ?? entry.totalAmount,
            paidDate: dto.payment.paidDate
              ? checkedDate(dto.payment.paidDate, 'paidDate')
              : entryDate,
            method: dto.payment.method,
            reference: dto.payment.reference ?? null,
          });
        }
        return entry.id;
      });
      return this.view(kind, await this.getRaw(this.db, kind, farmId, id));
    } catch (err) {
      if (dto.clientRequestId && isUniqueViolation(err)) {
        const again = await this.findByClientRequest(
          kind,
          farmId,
          dto.clientRequestId,
        );
        if (again) return this.view(kind, again); // a concurrent retry won the race
      }
      throw err;
    }
  }

  /** Manual entries only. Totals are recomputed; the total can never drop below what is already paid. */
  async updateEntry(
    kind: EntryKind,
    farmId: string,
    userId: string,
    id: string,
    dto: UpdateLedgerDto,
  ): Promise<EntryView> {
    if (dto.relatedFlockId)
      await this.flocks.assertFlockInFarm(dto.relatedFlockId, farmId);

    await this.dataSource.transaction(async (tx) => {
      const entry = await this.lock(tx, kind, farmId, id);
      if (entry.voidedAt)
        throw new ConflictException(
          'This entry is voided and cannot be edited',
        );
      if (entry.sourceType !== EntrySource.MANUAL) {
        throw new BadRequestException(
          'This entry was created automatically from inventory. Change it in inventory instead.',
        );
      }
      // Once the buyer has confirmed, the agreed terms are frozen. Notes stay
      // editable; anything else means void and record a new sale.
      if (kind === 'revenue' && (await this.acks.isConfirmed(farmId, id, tx))) {
        const touched = Object.entries(dto)
          .filter(([key, value]) => value !== undefined && key !== 'notes')
          .map(([key]) => key);
        if (touched.length > 0) {
          throw new ConflictException(
            `The buyer has confirmed this sale, so its terms are locked (${touched.join(', ')}). Void it with a reason and record a new sale instead.`,
          );
        }
      }

      const before = this.snapshot(entry);

      if (dto.entryDate !== undefined) {
        entry.entryDate = checkedDate(dto.entryDate, 'entryDate');
        this.assertNotFuture(entry.entryDate, 'Entry date');
      }
      if (dto.dueDate !== undefined)
        entry.dueDate = dto.dueDate
          ? checkedDate(dto.dueDate, 'dueDate')
          : null;
      if (entry.dueDate && entry.dueDate < entry.entryDate) {
        throw new BadRequestException('dueDate cannot be before entryDate');
      }
      if (dto.description !== undefined)
        entry.description = dto.description.trim();
      if (dto.category !== undefined)
        (entry as { category: string }).category = dto.category;
      if (dto.unit !== undefined) entry.unit = dto.unit;
      if (dto.relatedFlockId !== undefined)
        entry.relatedFlockId = dto.relatedFlockId ?? null;
      if (dto.counterparty !== undefined)
        entry.counterparty = dto.counterparty.trim() || null;
      if (dto.documentNumber !== undefined)
        entry.documentNumber = dto.documentNumber.trim() || null;
      if (dto.notes !== undefined) entry.notes = dto.notes;

      if (
        dto.quantity !== undefined ||
        dto.unitPrice !== undefined ||
        dto.totalAmount !== undefined
      ) {
        // A new lump-sum total without a new unit price means "treat as lump sum".
        const lumpSum =
          dto.totalAmount !== undefined && dto.unitPrice === undefined;
        const amounts = this.resolveAmounts({
          quantity: dto.quantity ?? entry.quantity,
          unitPrice: lumpSum ? null : (dto.unitPrice ?? entry.unitPrice),
          total: dto.totalAmount,
        });
        if (amounts.total + 0.001 < entry.amountPaid) {
          throw new ConflictException(
            `KES ${entry.amountPaid} is already paid against this entry. Void the payments first, or enter a total of at least that amount.`,
          );
        }
        entry.quantity = amounts.quantity;
        entry.unitPrice = amounts.unitPrice;
        entry.totalAmount = amounts.total;
      }

      if (kind === 'revenue') {
        const sale = entry as RevenueEntry;
        if (sale.buyerId && dto.counterparty !== undefined) {
          throw new BadRequestException(
            'This sale is linked to a buyer, so the name comes from the buyer record. Edit the buyer instead.',
          );
        }
        // Re-check only when something food-relevant changed, so a note edit on
        // an old sale is not blocked by a treatment that started later.
        const foodChanged =
          dto.category !== undefined ||
          dto.relatedFlockId !== undefined ||
          dto.entryDate !== undefined;
        if (foodChanged && sale.relatedFlockId) {
          await this.withdrawals.assertSellable(
            farmId,
            sale.relatedFlockId,
            sale.category,
            sale.entryDate,
          );
        }
      }

      entry.updatedBy = userId;
      await tx.save(entry);
      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: `${kind}.update`,
        entityType: kind === 'cost' ? 'cost_entry' : 'revenue_entry',
        entityId: id,
        before,
        after: this.snapshot(entry),
      });
    });
    return this.view(kind, await this.getRaw(this.db, kind, farmId, id));
  }

  /** Voids a manual entry. Payments must be voided first so cash history stays explicit. */
  async voidEntry(
    kind: EntryKind,
    farmId: string,
    userId: string,
    id: string,
    reason: string,
  ): Promise<EntryView> {
    await this.dataSource.transaction(async (tx) => {
      const entry = await this.lock(tx, kind, farmId, id);
      if (entry.voidedAt)
        throw new ConflictException('This entry is already voided');
      if (entry.sourceType !== EntrySource.MANUAL) {
        throw new BadRequestException(
          'This entry was created automatically from inventory. Void the inventory record instead.',
        );
      }
      if (entry.amountPaid > 0) {
        throw new ConflictException(
          `KES ${entry.amountPaid} has been paid against this entry. Void its payments first.`,
        );
      }
      const before = this.snapshot(entry);
      entry.voidedAt = new Date();
      entry.voidedBy = userId;
      entry.voidReason = reason;
      await tx.save(entry);
      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: `${kind}.void`,
        entityType: kind === 'cost' ? 'cost_entry' : 'revenue_entry',
        entityId: id,
        before,
        after: { voided: true },
        reason,
      });
    });
    return this.view(kind, await this.getRaw(this.db, kind, farmId, id));
  }

  async getEntry(
    kind: EntryKind,
    farmId: string,
    id: string,
  ): Promise<{ entry: EntryView; payments: FinancePayment[] }> {
    const entry = await this.getRaw(this.db, kind, farmId, id);
    const where: FindOptionsWhere<FinancePayment> =
      kind === 'cost'
        ? { farmId, costEntryId: id }
        : { farmId, revenueEntryId: id };
    const payments = await this.db.find(FinancePayment, {
      where,
      order: { paidDate: 'ASC', createdAt: 'ASC' },
    });
    const paymentActorMap = await resolveUserReferences(
      this.db,
      payments.flatMap((payment) => [payment.recordedBy, payment.voidedBy]),
    );
    for (const payment of payments) {
      Object.assign(payment, {
        recordedByActor: payment.recordedBy
          ? (paymentActorMap.get(payment.recordedBy) ?? null)
          : null,
        voidedByActor: payment.voidedBy
          ? (paymentActorMap.get(payment.voidedBy) ?? null)
          : null,
      });
    }
    return { entry: this.view(kind, entry), payments };
  }

  async listEntries(
    kind: EntryKind,
    farmId: string,
    f: EntryFilters,
  ): Promise<{ items: EntryView[]; total: number }> {
    const qb = this.repo(this.db, kind)
      .createQueryBuilder('e')
      .where('e.farmId = :farmId', { farmId });
    if (!f.includeVoided) qb.andWhere('e.voidedAt IS NULL');
    if (f.from) qb.andWhere('e.entryDate >= :from', { from: f.from });
    if (f.to) qb.andWhere('e.entryDate <= :to', { to: f.to });
    if (f.category)
      qb.andWhere('e.category = :category', { category: f.category });
    if (f.flockId)
      qb.andWhere('e.relatedFlockId = :flockId', { flockId: f.flockId });
    if (f.source) qb.andWhere('e.sourceType = :source', { source: f.source });
    if (f.counterparty) {
      const escaped = f.counterparty.replace(/[\\%_]/g, (c) => `\\${c}`);
      qb.andWhere('e.counterparty ILIKE :cp', { cp: `%${escaped}%` });
    }
    if (kind === 'revenue' && f.buyerId)
      qb.andWhere('e.buyerId = :buyerId', { buyerId: f.buyerId });
    if (kind === 'cost') {
      if (f.entryType)
        qb.andWhere('e.entryType = :entryType', { entryType: f.entryType });
    }
    if (f.paymentStatus) {
      if (kind === 'cost') {
        qb.andWhere('e.entryType != :usage', {
          usage: CostEntryType.STOCK_USAGE,
        });
      }
      if (f.paymentStatus === PaymentStatus.UNPAID)
        qb.andWhere('e.amountPaid = 0');
      if (f.paymentStatus === PaymentStatus.PARTIAL) {
        qb.andWhere('e.amountPaid > 0 AND e.amountPaid < e.totalAmount');
      }
      if (f.paymentStatus === PaymentStatus.PAID)
        qb.andWhere('e.amountPaid >= e.totalAmount');
    }
    const [rows, total] = await qb
      .orderBy('e.entryDate', 'DESC')
      .addOrderBy('e.createdAt', 'DESC')
      .take(f.limit)
      .skip(f.offset)
      .getManyAndCount();

    const actorMap = await resolveUserReferences(
      this.db,
      rows.flatMap((row) => [row.recordedBy, row.updatedBy, row.voidedBy]),
    );
    for (const row of rows) {
      Object.assign(row, {
        recordedByActor: row.recordedBy
          ? (actorMap.get(row.recordedBy) ?? null)
          : null,
        updatedByActor: row.updatedBy
          ? (actorMap.get(row.updatedBy) ?? null)
          : null,
        voidedByActor: row.voidedBy
          ? (actorMap.get(row.voidedBy) ?? null)
          : null,
      });
    }
    return { items: rows.map((r) => this.view(kind, r)), total };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PAYMENTS
  // ───────────────────────────────────────────────────────────────────────────

  /** Pays (part of) a cost or revenue entry. Rejects overpayment and duplicate references. */
  async recordPayment(
    farmId: string,
    userId: string | null,
    dto: RecordPaymentDto,
  ): Promise<{ payment: FinancePayment; entry: EntryView }> {
    if (!!dto.costEntryId === !!dto.revenueEntryId) {
      throw new BadRequestException(
        'Provide exactly one of costEntryId or revenueEntryId',
      );
    }
    const kind: EntryKind = dto.costEntryId ? 'cost' : 'revenue';
    const entryId = (dto.costEntryId ?? dto.revenueEntryId) as string;
    const paidDate = checkedDate(dto.paidDate, 'paidDate');

    if (dto.clientRequestId) {
      const existing = await this.db.findOne(FinancePayment, {
        where: { farmId, clientRequestId: dto.clientRequestId },
      });
      if (existing) {
        const target =
          existing.costEntryId ?? (existing.revenueEntryId as string);
        const entry = await this.getRaw(
          this.db,
          existing.costEntryId ? 'cost' : 'revenue',
          farmId,
          target,
        );
        return {
          payment: existing,
          entry: this.view(existing.costEntryId ? 'cost' : 'revenue', entry),
        };
      }
    }

    const paymentId = await this.dataSource.transaction(async (tx) => {
      await this.lockSaleBackingEntry(tx, kind, farmId, entryId);
      const entry = await this.lock(tx, kind, farmId, entryId);
      const payment = await this.payAgainst(tx, kind, entry, {
        userId,
        amount: dto.amount,
        paidDate,
        method: dto.method,
        reference: dto.reference ?? null,
        notes: dto.notes ?? null,
        clientRequestId: dto.clientRequestId ?? null,
      });
      return payment.id;
    });
    const payment = await this.db.findOneOrFail(FinancePayment, {
      where: { id: paymentId },
    });
    return {
      payment,
      entry: this.view(kind, await this.getRaw(this.db, kind, farmId, entryId)),
    };
  }

  async voidPayment(
    farmId: string,
    userId: string,
    paymentId: string,
    reason: string,
  ): Promise<{ payment: FinancePayment; entry: EntryView }> {
    const outcome = await this.dataSource.transaction(async (tx) => {
      const probe = await tx.findOne(FinancePayment, {
        where: { id: paymentId, farmId },
      });
      if (!probe) throw new NotFoundException('Payment not found');
      const kind: EntryKind = probe.costEntryId ? 'cost' : 'revenue';
      const entryId = (probe.costEntryId ?? probe.revenueEntryId) as string;

      await this.lockSaleBackingEntry(tx, kind, farmId, entryId);
      const entry = await this.lock(tx, kind, farmId, entryId); // same lock order as payAgainst
      const payment = await tx.findOne(FinancePayment, {
        where: { id: paymentId, farmId },
      });
      if (!payment) throw new NotFoundException('Payment not found');
      if (payment.voidedAt)
        throw new ConflictException('Payment is already voided');

      payment.voidedAt = new Date();
      payment.voidedBy = userId;
      payment.voidReason = reason;
      await tx.save(payment);

      entry.amountPaid = round2(Math.max(0, entry.amountPaid - payment.amount));
      await tx.save(entry);

      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: 'payment.void',
        entityType: 'payment',
        entityId: paymentId,
        before: {
          amount: payment.amount,
          paidDate: payment.paidDate,
          method: payment.method,
          reference: payment.reference,
        },
        after: { voided: true },
        reason,
      });
      return { kind, entryId, paymentId };
    });
    return {
      payment: await this.db.findOneOrFail(FinancePayment, {
        where: { id: outcome.paymentId },
      }),
      entry: this.view(
        outcome.kind,
        await this.getRaw(this.db, outcome.kind, farmId, outcome.entryId),
      ),
    };
  }

  async listPayments(
    farmId: string,
    f: PaymentFilters,
  ): Promise<{ items: FinancePayment[]; total: number }> {
    const qb = this.db
      .getRepository(FinancePayment)
      .createQueryBuilder('p')
      .where('p.farmId = :farmId', { farmId });
    if (!f.includeVoided) qb.andWhere('p.voidedAt IS NULL');
    if (f.from) qb.andWhere('p.paidDate >= :from', { from: f.from });
    if (f.to) qb.andWhere('p.paidDate <= :to', { to: f.to });
    if (f.method) qb.andWhere('p.method = :method', { method: f.method });
    if (f.direction)
      qb.andWhere('p.direction = :direction', { direction: f.direction });
    if (f.entryId) {
      qb.andWhere('(p.costEntryId = :entryId OR p.revenueEntryId = :entryId)', {
        entryId: f.entryId,
      });
    }
    const [items, total] = await qb
      .orderBy('p.paidDate', 'DESC')
      .addOrderBy('p.createdAt', 'DESC')
      .take(f.limit)
      .skip(f.offset)
      .getManyAndCount();

    const paymentActorMap = await resolveUserReferences(
      this.db,
      items.flatMap((payment) => [payment.recordedBy, payment.voidedBy]),
    );
    for (const payment of items) {
      Object.assign(payment, {
        recordedByActor: payment.recordedBy
          ? (paymentActorMap.get(payment.recordedBy) ?? null)
          : null,
        voidedByActor: payment.voidedBy
          ? (paymentActorMap.get(payment.voidedBy) ?? null)
          : null,
      });
    }
    return { items, total };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SETTINGS, BUDGETS, AUDIT
  // ───────────────────────────────────────────────────────────────────────────

  async getSettings(farmId: string): Promise<{
    openingCashBalance: number;
    openingBalanceDate: string | null;
    configured: boolean;
  }> {
    const s = await this.db.findOne(FinanceSettings, { where: { farmId } });
    return {
      openingCashBalance: s?.openingCashBalance ?? 0,
      openingBalanceDate: s?.openingBalanceDate ?? null,
      configured: !!s?.openingBalanceDate,
    };
  }

  async updateSettings(
    farmId: string,
    userId: string,
    dto: UpdateFinanceSettingsDto,
  ) {
    const openingBalanceDate = checkedDate(
      dto.openingBalanceDate,
      'openingBalanceDate',
    );
    await this.dataSource.transaction(async (tx) => {
      let s = await tx.findOne(FinanceSettings, { where: { farmId } });
      const before = s
        ? {
            openingCashBalance: s.openingCashBalance,
            openingBalanceDate: s.openingBalanceDate,
          }
        : null;
      if (!s) s = tx.create(FinanceSettings, { farmId });
      s.openingCashBalance = round2(dto.openingCashBalance);
      s.openingBalanceDate = openingBalanceDate;
      await tx.save(s);
      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: 'settings.update',
        entityType: 'settings',
        entityId: s.id,
        before,
        after: {
          openingCashBalance: s.openingCashBalance,
          openingBalanceDate: s.openingBalanceDate,
        },
      });
    });
    return this.getSettings(farmId);
  }

  async upsertBudget(
    farmId: string,
    userId: string,
    period: string,
    category: CostCategory,
    dto: UpsertBudgetDto,
  ): Promise<BudgetLine> {
    assertPeriod(period);
    return this.dataSource.transaction(async (tx) => {
      let line = await tx.findOne(BudgetLine, {
        where: { farmId, period, category },
      });
      const before = line ? { amount: line.amount, notes: line.notes } : null;
      if (!line) line = tx.create(BudgetLine, { farmId, period, category });
      line.amount = round2(dto.amount);
      line.notes = dto.notes ?? null;
      line.updatedBy = userId;
      const saved = await tx.save(line);
      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: 'budget.upsert',
        entityType: 'budget',
        entityId: saved.id,
        before,
        after: { period, category, amount: saved.amount },
      });
      return saved;
    });
  }

  async deleteBudget(
    farmId: string,
    userId: string,
    period: string,
    category: CostCategory,
  ) {
    assertPeriod(period);
    await this.dataSource.transaction(async (tx) => {
      const line = await tx.findOne(BudgetLine, {
        where: { farmId, period, category },
      });
      if (!line) throw new NotFoundException('Budget line not found');
      await tx.remove(line);
      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: 'budget.delete',
        entityType: 'budget',
        entityId: null,
        before: { period, category, amount: line.amount },
        after: null,
      });
    });
    return { deleted: true };
  }

  async getAudit(farmId: string, q: Record<string, string | undefined>) {
    const entityType = q.entityType;
    const entityId = parseUuidParam(q.entityId, 'entityId');
    const limit = parseIntParam(q.limit, 'limit', 50, 1, 200);
    const offset = parseIntParam(q.offset, 'offset', 0, 0, 1_000_000);
    const [items, total] = await this.db.findAndCount(FinanceAuditLog, {
      where: {
        farmId,
        ...(entityType ? { entityType } : {}),
        ...(entityId ? { entityId } : {}),
      },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
    const actorMap = await resolveUserReferences(
      this.db,
      items.map((item) => item.actorId),
    );
    const enrichedItems = items.map((item) =>
      Object.assign(item, {
        actor: item.actorId ? (actorMap.get(item.actorId) ?? null) : null,
      }),
    );
    return { items: enrichedItems, total };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SYSTEM ENTRIES (inventory events). Idempotent per (farm, source, sourceId).
  // ───────────────────────────────────────────────────────────────────────────

  async createSystemCost(
    input: SystemCostInput,
  ): Promise<{ entry: CostEntry | null; created: boolean }> {
    const total = round2(input.totalAmount);
    if (!(total > 0)) return { entry: null, created: false }; // nothing to record

    const existing = await this.findSystemEntry(
      input.farmId,
      input.sourceType,
      input.sourceId,
    );
    if (existing) return { entry: existing, created: false };

    const quantity =
      input.quantity !== null && input.quantity > 0 ? input.quantity : null;
    try {
      const entry = await this.db.save(
        this.db.create(CostEntry, {
          farmId: input.farmId,
          entryType: input.entryType,
          category: input.category,
          description: input.description.slice(0, 150),
          entryDate: input.entryDate,
          quantity,
          unit: input.unit,
          unitPrice: quantity ? round4(total / quantity) : null,
          totalAmount: total,
          amountPaid: 0,
          dueDate: input.dueDate ?? null,
          relatedFlockId: input.relatedFlockId ?? null,
          relatedInventoryItemId: input.relatedInventoryItemId ?? null,
          counterparty: input.counterparty ?? null,
          documentNumber: input.documentNumber ?? null,
          sourceType: input.sourceType,
          sourceId: input.sourceId,
          recordedBy: null,
        }),
      );
      return { entry, created: true };
    } catch (err) {
      if (isUniqueViolation(err)) {
        // Lost a race with a replay: the entry exists, which is what we wanted.
        return {
          entry: await this.findSystemEntry(
            input.farmId,
            input.sourceType,
            input.sourceId,
          ),
          created: false,
        };
      }
      throw err;
    }
  }

  /** Voids the entry mirroring a voided inventory record. Payments (if any) stay: that cash really moved. */
  async voidSystemCost(
    farmId: string,
    sourceType: EntrySource,
    sourceId: string,
    reason: string,
  ): Promise<'voided' | 'already' | 'missing'> {
    return this.dataSource.transaction(async (tx) => {
      const probe = await tx.findOne(CostEntry, {
        where: { farmId, sourceType, sourceId },
      });
      if (!probe) return 'missing';
      const entry = await this.lock(tx, 'cost', farmId, probe.id);
      if (entry.voidedAt) return 'already';
      entry.voidedAt = new Date();
      entry.voidedBy = null;
      entry.voidReason = reason;
      await tx.save(entry);
      await this.audit(tx, {
        farmId,
        actorId: null,
        action: 'cost.void',
        entityType: 'cost_entry',
        entityId: entry.id,
        before: this.snapshot(entry),
        after: { voided: true },
        reason,
      });
      return 'voided';
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SALES MIRROR (Sales events). Idempotent per (farm, SALES_MODULE, saleId).
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Mirrors one SaleChanged event into the ledger: creates the revenue entry,
   * updates it, or voids it. The event carries the whole current state and a
   * revision, so replays and out-of-order delivery are harmless.
   *
   * Lock order: this takes only the revenue entry lock. It must never take the
   * Sale row lock, because payments on a sale-backed entry take Sale first and
   * then the entry, and the opposite order would deadlock.
   *
   * Sale-backed entries are not manual, so updateEntry and voidEntry already
   * refuse them: a sale is changed in Sales, never here.
   */
  async applySaleChanged(p: SaleChangedPayload): Promise<SaleSyncResult> {
    try {
      return await this.syncSale(p);
    } catch (err) {
      // Two deliveries of the same event raced to create the entry. The loser
      // retries once and takes the update path.
      if (isUniqueViolation(err)) return this.syncSale(p);
      throw err;
    }
  }

  private syncSale(p: SaleChangedPayload): Promise<SaleSyncResult> {
    return this.dataSource.transaction(async (tx): Promise<SaleSyncResult> => {
      const probe = await tx.findOne(RevenueEntry, {
        where: {
          farmId: p.farmId,
          sourceType: EntrySource.SALES_MODULE,
          sourceId: p.saleId,
        },
      });
      let entry = probe
        ? ((await this.lock(tx, 'revenue', p.farmId, probe.id)) as RevenueEntry)
        : null;

      if (entry && p.revision <= (entry.sourceRevision ?? 0)) return 'stale';

      if (p.status === SaleStatus.VOIDED) {
        if (!entry) return 'skipped';
        if (entry.amountPaid > 0) {
          await this.audit(tx, {
            farmId: p.farmId,
            actorId: null,
            action: 'revenue.sale_void_blocked',
            entityType: 'revenue_entry',
            entityId: entry.id,
            before: this.snapshot(entry),
            after: { saleRevision: p.revision },
            reason: 'The sale was voided but payments are recorded against it',
          });
          return 'conflict';
        }
        const before = this.snapshot(entry);
        entry.voidedAt = new Date();
        entry.voidedBy = null;
        entry.voidReason = (p.voidReason ?? 'Sale voided').slice(0, 300);
        entry.sourceRevision = p.revision;
        await tx.save(entry);
        await this.audit(tx, {
          farmId: p.farmId,
          actorId: null,
          action: 'revenue.void',
          entityType: 'revenue_entry',
          entityId: entry.id,
          before,
          after: { voided: true },
          reason: entry.voidReason,
        });
        return 'applied';
      }

      const f = mapSaleToEntryFields(p);
      if (!entry) {
        entry = await tx.save(
          tx.create(RevenueEntry, {
            farmId: p.farmId,
            ...f,
            amountPaid: 0,
            sourceType: EntrySource.SALES_MODULE,
            sourceId: p.saleId,
            sourceRevision: p.revision,
            recordedBy: p.recordedBy,
          }),
        );
        await this.audit(tx, {
          farmId: p.farmId,
          actorId: p.recordedBy,
          action: 'revenue.sale_posted',
          entityType: 'revenue_entry',
          entityId: entry.id,
          before: null,
          after: this.snapshot(entry),
        });
      } else {
        if (entry.voidedAt || f.totalAmount + 0.001 < entry.amountPaid) {
          await this.audit(tx, {
            farmId: p.farmId,
            actorId: null,
            action: 'revenue.sale_sync_blocked',
            entityType: 'revenue_entry',
            entityId: entry.id,
            before: this.snapshot(entry),
            after: { saleRevision: p.revision, totalAmount: f.totalAmount },
            reason: entry.voidedAt
              ? 'The ledger entry is voided but the sale changed'
              : 'The new sale total is below what has been paid',
          });
          return 'conflict';
        }
        const before = this.snapshot(entry);
        Object.assign(entry, f);
        entry.sourceRevision = p.revision;
        await tx.save(entry);
        await this.audit(tx, {
          farmId: p.farmId,
          actorId: null,
          action: 'revenue.sale_sync',
          entityType: 'revenue_entry',
          entityId: entry.id,
          before,
          after: this.snapshot(entry),
        });
      }

      if (p.initialPayment) await this.postInitialSalePayment(tx, entry, p);
      return 'applied';
    });
  }

  /**
   * The "paid now" part of a new sale. The sale id is the payment's
   * clientRequestId, so a replay (or a later revision that still carries it)
   * never pays twice. If the payment is refused, for example an M-Pesa code
   * already recorded elsewhere, the entry stays and the payment is left out:
   * that guard exists to stop double-counted cash, so it is not bypassed.
   * The refusal is audit-logged so a person can record the payment properly.
   */
  private async postInitialSalePayment(
    tx: EntityManager,
    entry: RevenueEntry,
    p: SaleChangedPayload,
  ): Promise<void> {
    const ip = p.initialPayment;
    if (!ip) return;
    const already = await tx.count(FinancePayment, {
      where: { farmId: p.farmId, clientRequestId: p.saleId },
    });
    if (already > 0) return;
    const amount = Math.min(round2(ip.amount), round2(entry.totalAmount - entry.amountPaid));
    if (!(amount > 0)) return;

    // A refused insert aborts a Postgres transaction; the savepoint keeps the
    // entry (and the audit row below) alive.
    await tx.query('SAVEPOINT sale_initial_payment');
    try {
      await this.payAgainst(tx, 'revenue', entry, {
        userId: p.recordedBy,
        amount,
        paidDate: ip.paidDate,
        method: toPaymentMethod(ip.method),
        reference: ip.reference,
        notes: 'Paid at the time of sale',
        clientRequestId: p.saleId,
      });
      await tx.query('RELEASE SAVEPOINT sale_initial_payment');
    } catch (err) {
      await tx.query('ROLLBACK TO SAVEPOINT sale_initial_payment');
      if (!(err instanceof ConflictException)) throw err;
      await this.audit(tx, {
        farmId: p.farmId,
        actorId: p.recordedBy,
        action: 'revenue.initial_payment_rejected',
        entityType: 'revenue_entry',
        entityId: entry.id,
        before: null,
        after: {
          amount,
          paidDate: ip.paidDate,
          method: ip.method,
          reference: ip.reference,
        },
        reason: err.message,
      });
    }
  }

  /**
   * For a revenue entry mirrored from a sale: take the SALE row lock before
   * the entry lock. Sales voids take the Sale lock first and then ask Finance
   * what has been paid, so a void and a payment are serialised: whichever
   * comes second sees the other's committed result. Refuses voided sales.
   * Cost entries and manual revenue entries have no sale and are unaffected.
   */
  private async lockSaleBackingEntry(
    tx: EntityManager,
    kind: EntryKind,
    farmId: string,
    entryId: string,
  ): Promise<void> {
    if (kind !== 'revenue') return;
    const probe = await tx.findOne(RevenueEntry, { where: { id: entryId, farmId } });
    if (probe?.sourceType === EntrySource.SALES_MODULE && probe.sourceId) {
      await this.sales.lockSaleForPayment(tx, farmId, probe.sourceId);
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // INTERNALS
  // ───────────────────────────────────────────────────────────────────────────

  private repo(db: EntityManager, kind: EntryKind): Repository<LedgerEntry> {
    return db.getRepository(
      kind === 'cost' ? CostEntry : RevenueEntry,
    ) as unknown as Repository<LedgerEntry>;
  }

  private async getRaw(
    db: EntityManager,
    kind: EntryKind,
    farmId: string,
    id: string,
  ): Promise<LedgerEntry> {
    const entry = await this.repo(db, kind).findOne({ where: { id, farmId } });
    if (!entry)
      throw new NotFoundException(
        `${kind === 'cost' ? 'Cost' : 'Revenue'} entry not found`,
      );

    const actorMap = await resolveUserReferences(db, [
      entry.recordedBy,
      entry.updatedBy,
      entry.voidedBy,
    ]);
    Object.assign(entry, {
      recordedByActor: entry.recordedBy
        ? (actorMap.get(entry.recordedBy) ?? null)
        : null,
      updatedByActor: entry.updatedBy
        ? (actorMap.get(entry.updatedBy) ?? null)
        : null,
      voidedByActor: entry.voidedBy
        ? (actorMap.get(entry.voidedBy) ?? null)
        : null,
    });
    return entry;
  }

  /** SELECT ... FOR UPDATE, scoped to the farm. Always the first lock taken in a transaction. */
  private async lock(
    tx: EntityManager,
    kind: EntryKind,
    farmId: string,
    id: string,
  ): Promise<LedgerEntry> {
    const entry = await this.repo(tx, kind)
      .createQueryBuilder('e')
      .setLock('pessimistic_write')
      .where('e.id = :id AND e.farmId = :farmId', { id, farmId })
      .getOne();
    if (!entry)
      throw new NotFoundException(
        `${kind === 'cost' ? 'Cost' : 'Revenue'} entry not found`,
      );
    return entry;
  }

  private async findByClientRequest(
    kind: EntryKind,
    farmId: string,
    clientRequestId?: string,
  ): Promise<LedgerEntry | null> {
    if (!clientRequestId) return null;
    return this.repo(this.db, kind).findOne({
      where: { farmId, clientRequestId } as FindOptionsWhere<LedgerEntry>,
    });
  }

  private findSystemEntry(
    farmId: string,
    sourceType: EntrySource,
    sourceId: string,
  ): Promise<CostEntry | null> {
    return this.db.findOne(CostEntry, {
      where: { farmId, sourceType, sourceId },
    });
  }

  /** Caller must hold the entry lock (or have just created the entry in this transaction). */
  private async payAgainst(
    tx: EntityManager,
    kind: EntryKind,
    entry: LedgerEntry,
    p: PaymentInput,
  ): Promise<FinancePayment> {
    if (entry.voidedAt)
      throw new ConflictException('This entry is voided and cannot be paid');
    if (
      kind === 'cost' &&
      (entry as CostEntry).entryType === CostEntryType.STOCK_USAGE
    ) {
      throw new BadRequestException(
        'Stock usage is a non-cash cost and cannot be paid. Pay the stock purchase instead.',
      );
    }
    const amount = round2(p.amount);
    if (!(amount > 0))
      throw new BadRequestException('Payment amount must be greater than zero');
    this.assertNotFuture(p.paidDate, 'Payment date');
    const outstanding = round2(entry.totalAmount - entry.amountPaid);
    if (amount > outstanding + 0.001) {
      throw new BadRequestException(
        `Payment of ${amount} exceeds the outstanding balance of ${outstanding}`,
      );
    }

    let payment: FinancePayment;
    try {
      payment = await tx.save(
        tx.create(FinancePayment, {
          farmId: entry.farmId,
          direction:
            kind === 'cost' ? PaymentDirection.OUT : PaymentDirection.IN,
          costEntryId: kind === 'cost' ? entry.id : null,
          revenueEntryId: kind === 'revenue' ? entry.id : null,
          amount,
          paidDate: p.paidDate,
          method: p.method,
          reference: p.reference?.trim() || null,
          notes: p.notes ?? null,
          clientRequestId: p.clientRequestId ?? null,
          recordedBy: p.userId,
        }),
      );
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException(
          'A payment with this reference or request id is already recorded',
        );
      }
      throw err;
    }
    entry.amountPaid = round2(entry.amountPaid + amount);
    await tx.save(entry);
    return payment;
  }

  /**
   * Quantity x unit price gives the total; a lump sum is allowed without them.
   * A client total that disagrees with quantity x price by more than KES 1 is
   * rejected, which catches mistyped digits.
   */
  private resolveAmounts(input: {
    quantity?: number | null;
    unitPrice?: number | null;
    total?: number | null;
  }): { quantity: number | null; unitPrice: number | null; total: number } {
    const quantity = input.quantity ?? null;
    const unitPrice = input.unitPrice ?? null;
    const given = input.total ?? null;

    if (quantity !== null && unitPrice !== null) {
      const computed = round2(quantity * unitPrice);
      if (given !== null && Math.abs(computed - given) > 1) {
        throw new BadRequestException(
          `Total ${given} does not match quantity x unit price (${computed}). Check the figures.`,
        );
      }
      if (!(computed > 0))
        throw new BadRequestException('Total must be greater than zero');
      return { quantity, unitPrice: round4(unitPrice), total: computed };
    }
    if (given === null) {
      throw new BadRequestException(
        'Provide either quantity and unit price, or a total amount',
      );
    }
    const total = round2(given);
    if (!(total > 0))
      throw new BadRequestException('Total must be greater than zero');
    return {
      quantity,
      unitPrice: quantity && quantity > 0 ? round4(total / quantity) : null,
      total,
    };
  }

  private view(kind: EntryKind, entry: LedgerEntry): EntryView {
    const usage =
      kind === 'cost' &&
      (entry as CostEntry).entryType === CostEntryType.STOCK_USAGE;
    if (usage)
      return { ...entry, outstanding: 0, paymentStatus: null } as EntryView;
    const remaining = round2(entry.totalAmount - entry.amountPaid);
    const paymentStatus =
      remaining <= 0
        ? PaymentStatus.PAID
        : entry.amountPaid > 0
          ? PaymentStatus.PARTIAL
          : PaymentStatus.UNPAID;
    return {
      ...entry,
      outstanding: entry.voidedAt ? 0 : remaining,
      paymentStatus,
    } as EntryView;
  }

  private snapshot(entry: LedgerEntry): Record<string, unknown> {
    return {
      category: entry.category,
      description: entry.description,
      entryDate: entry.entryDate,
      quantity: entry.quantity,
      unit: entry.unit,
      unitPrice: entry.unitPrice,
      totalAmount: entry.totalAmount,
      amountPaid: entry.amountPaid,
      dueDate: entry.dueDate,
      relatedFlockId: entry.relatedFlockId,
      counterparty: entry.counterparty,
      buyerId: (entry as RevenueEntry).buyerId ?? null,
      documentNumber: entry.documentNumber,
      notes: entry.notes,
    };
  }

  private async audit(
    tx: EntityManager,
    a: {
      farmId: string;
      actorId: string | null;
      action: string;
      entityType: string;
      entityId: string | null;
      before?: Record<string, unknown> | null;
      after?: Record<string, unknown> | null;
      reason?: string | null;
    },
  ): Promise<void> {
    await tx.save(
      tx.create(FinanceAuditLog, {
        farmId: a.farmId,
        actorId: a.actorId,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        before: a.before ?? null,
        after: a.after ?? null,
        reason: a.reason ?? null,
      }),
    );
  }

  /** A date may be at most one day ahead, to tolerate clients in another timezone. */
  private assertNotFuture(dateISO: string, label: string): void {
    if (dateISO > addDaysISO(todayISO(), 1)) {
      throw new BadRequestException(`${label} cannot be in the future`);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Query-string parsing for list endpoints (kept next to the filters it feeds)
// ─────────────────────────────────────────────────────────────────────────────

export function parseEntryFilters(
  kind: EntryKind,
  q: Record<string, string | undefined>,
): EntryFilters {
  const categories: readonly string[] =
    kind === 'cost'
      ? Object.values(CostCategory)
      : Object.values(RevenueCategory);
  return {
    from: q.from ? checkedDate(q.from, 'from') : undefined,
    to: q.to ? checkedDate(q.to, 'to') : undefined,
    category: parseEnumParam(q.category, 'category', categories),
    flockId: parseUuidParam(q.flockId, 'flockId'),
    counterparty: q.counterparty?.trim() || undefined,
    buyerId:
      kind === 'revenue' ? parseUuidParam(q.buyerId, 'buyerId') : undefined,
    paymentStatus: parseEnumParam(
      q.paymentStatus,
      'paymentStatus',
      Object.values(PaymentStatus),
    ),
    entryType:
      kind === 'cost'
        ? parseEnumParam(q.entryType, 'entryType', Object.values(CostEntryType))
        : undefined,
    source: parseEnumParam(q.source, 'source', Object.values(EntrySource)),
    includeVoided: parseBoolParam(q.includeVoided),
    limit: parseIntParam(q.limit, 'limit', 50, 1, 200),
    offset: parseIntParam(q.offset, 'offset', 0, 0, 1_000_000),
  };
}

export function parsePaymentFilters(
  q: Record<string, string | undefined>,
): PaymentFilters {
  return {
    from: q.from ? checkedDate(q.from, 'from') : undefined,
    to: q.to ? checkedDate(q.to, 'to') : undefined,
    method: parseEnumParam(q.method, 'method', Object.values(PaymentMethod)),
    direction: parseEnumParam(
      q.direction,
      'direction',
      Object.values(PaymentDirection),
    ),
    entryId: parseUuidParam(q.entryId, 'entryId'),
    includeVoided: parseBoolParam(q.includeVoided),
    limit: parseIntParam(q.limit, 'limit', 50, 1, 200),
    offset: parseIntParam(q.offset, 'offset', 0, 0, 1_000_000),
  };
}
