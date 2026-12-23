import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, EntityManager, In } from 'typeorm';

import { BuyersService } from './buyers/buyers.service';
import { RecordSalePaymentDto } from './dtos/sale-payment.dto';
import { CreateSaleDto, UpdateSaleDto } from './dtos/sale.dto';
import {
  Buyer,
  PendingPayment,
  Sale,
  SaleAcknowledgement,
  SaleLine,
  SalesAuditLog,
} from './entities';
import { AckStatus } from './enums/acknowledgement.enums';
import { PaymentTerms, SaleCategory, SaleStatus } from './enums/sale.enums';
import { SaleChangedPayload, SalesEvents } from './events/sale.events';
import { SALE_SETTLEMENT_PORT } from './ports/sale-settlement.port';
import type {
  SalePaymentView,
  SaleSettlementPort,
  SaleSettlementSummary,
} from './ports/sale-settlement.port';
import { SALE_FULFILMENT_PORT } from './ports/sale-fulfilment.port';
import type { SaleFulfilmentPort } from './ports/sale-fulfilment.port';
import { QTY_TOLERANCE, deriveTerms, resolveLines } from './utils/sale-calc';
import type { ResolvedSaleLine } from './utils/sale-calc';
import { computeFulfilment } from './utils/fulfilment.util';
import type { SaleFulfilment } from './utils/fulfilment.util';
import { allocateReceiptNumber } from './utils/receipt-number';
import { paidSoFar } from './utils/settlement.util';
import {
  addDaysISO,
  checkedDate,
  isUniqueViolation,
  parseBoolParam,
  parseEnumParam,
  parseIntParam,
  parseUuidParam,
  round2,
  todayISO,
} from './utils/sales.utils';

export type SaleView = Sale & {
  lines: SaleLine[];
  buyerName: string | null;
  /** The buyer has confirmed: terms are locked (only notes can change). */
  termsLocked: boolean;
  /** Money side from Finance. Null when Finance could not be reached. */
  settlement: SaleSettlementSummary | null;
  /** Delivery progress from Dispatch (always "none" if Dispatch is not installed). Null if unavailable. */
  fulfilment: SaleFulfilment | null;
};

/** What Dispatch needs to know about a sale. */
export interface SaleForDispatch {
  id: string;
  status: SaleStatus;
  receiptNumber: string | null;
  buyerId: string | null;
  buyerName: string | null;
  buyerPhone: string | null;
  lines: {
    id: string;
    position: number;
    description: string;
    quantity: number;
    unit: string;
    stockItemId: string | null;
  }[];
}

export interface SaleFilters {
  from?: string;
  to?: string;
  category?: SaleCategory;
  buyerId?: string;
  search?: string;
  includeVoided: boolean;
  limit: number;
  offset: number;
}

export function parseSaleFilters(
  q: Record<string, string | undefined>,
): SaleFilters {
  return {
    from: q.from ? checkedDate(q.from, 'from') : undefined,
    to: q.to ? checkedDate(q.to, 'to') : undefined,
    category: parseEnumParam<SaleCategory>(
      q.category,
      'category',
      Object.values(SaleCategory),
    ),
    buyerId: parseUuidParam(q.buyerId, 'buyerId'),
    search: q.search?.trim() || undefined,
    includeVoided: parseBoolParam(q.includeVoided),
    limit: parseIntParam(q.limit, 'limit', 50, 1, 200),
    offset: parseIntParam(q.offset, 'offset', 0, 0, 1_000_000),
  };
}

const CREDIT_NEEDS_BUYER =
  'A credit sale needs a buyer. Pick or add the buyer, or record the full payment now.';
const CREDIT_NEEDS_DUE_DATE =
  'A credit sale needs a due date so the debt can be tracked.';

/**
 * The commercial record of a sale. Holds no money (Finance does), no stock
 * and no deliveries (Dispatch does).
 *
 * Rules enforced here:
 *  - totals are computed by the server from the lines;
 *  - sales are never deleted, only voided (with a reason);
 *  - every change bumps `revision` and is audit-logged in the same
 *    transaction, then announced with one SaleChanged event;
 *  - editing or voiding takes the Sale row lock first, then asks Finance what
 *    has been paid (fail closed: if Finance cannot answer, the change is
 *    refused). Finance takes the same lock before recording a payment, so a
 *    void and a payment cannot both succeed;
 *  - once the buyer confirms, the terms are locked.
 */
@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly buyers: BuyersService,
    private readonly events: EventEmitter2,
    @Inject(SALE_SETTLEMENT_PORT)
    private readonly settlement: SaleSettlementPort,
    @Inject(SALE_FULFILMENT_PORT)
    private readonly fulfilment: SaleFulfilmentPort,
  ) {}

  private get db(): EntityManager {
    return this.dataSource.manager;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Create
  // ───────────────────────────────────────────────────────────────────────────

  async createSale(
    farmId: string,
    userId: string,
    dto: CreateSaleDto,
  ): Promise<SaleView> {
    const replay = await this.findByClientRequest(farmId, dto.clientRequestId);
    if (replay) return this.getSale(farmId, replay.id);

    const saleDate = checkedDate(dto.saleDate, 'saleDate');
    this.assertNotFuture(saleDate, 'Sale date');
    let dueDate = dto.dueDate ? checkedDate(dto.dueDate, 'dueDate') : null;
    if (dueDate && dueDate < saleDate) {
      throw new BadRequestException('dueDate cannot be before saleDate');
    }

    const { lines, total } = resolveLines(dto.lines, dto.expectedTotal);
    const buyer = dto.buyerId
      ? await this.buyers.getActive(farmId, dto.buyerId)
      : null;

    let pay: PendingPayment | null = null;
    if (dto.payment) {
      const amount = round2(dto.payment.amount ?? total);
      if (!(amount > 0)) {
        throw new BadRequestException(
          'Payment amount must be greater than zero',
        );
      }
      if (amount > total + 0.001) {
        throw new BadRequestException(
          `Payment of ${amount} exceeds the sale total of ${total}`,
        );
      }
      const paidDate = dto.payment.paidDate
        ? checkedDate(dto.payment.paidDate, 'paidDate')
        : saleDate;
      this.assertNotFuture(paidDate, 'Payment date');
      pay = {
        method: dto.payment.method,
        amount,
        paidDate,
        reference: dto.payment.reference?.trim() || null,
      };
    }

    const terms = deriveTerms(total, pay?.amount ?? 0);
    if (terms === PaymentTerms.CREDIT) {
      if (!buyer) throw new BadRequestException(CREDIT_NEEDS_BUYER);
      if (!dueDate) throw new BadRequestException(CREDIT_NEEDS_DUE_DATE);
    } else {
      dueDate = null; // a fully paid sale has no due date
    }

    let saleId: string;
    try {
      saleId = await this.dataSource.transaction(async (tx) => {
        const receiptNumber =
          dto.receiptNumber?.trim() ||
          (await allocateReceiptNumber(tx, farmId));
        const sale = await tx.save(
          tx.create(Sale, {
            farmId,
            buyerId: buyer?.id ?? null,
            receiptNumber,
            saleDate,
            category: dto.category,
            terms,
            dueDate,
            status: SaleStatus.CONFIRMED,
            totalAmount: total,
            revision: 1,
            financePostedRevision: 0,
            pendingPayment: pay,
            clientRequestId: dto.clientRequestId ?? null,
            notes: dto.notes?.trim() || null,
            recordedBy: userId,
          }),
        );
        await tx.save(
          lines.map(({ id: _ignored, ...l }) =>
            tx.create(SaleLine, { saleId: sale.id, ...l }),
          ),
        );
        await this.audit(tx, {
          farmId,
          actorId: userId,
          action: 'sale.create',
          entityId: sale.id,
          after: await this.snapshot(tx, sale),
        });
        return sale.id;
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        // Two identical submits racing: the second one gets the first one's sale.
        const raced = await this.findByClientRequest(
          farmId,
          dto.clientRequestId,
        );
        if (raced) return this.getSale(farmId, raced.id);
        throw new ConflictException(
          'This receipt number is already used on this farm',
        );
      }
      throw err;
    }

    await this.emitChanged(saleId);
    return this.getSale(farmId, saleId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Read
  // ───────────────────────────────────────────────────────────────────────────

  async getSale(farmId: string, id: string): Promise<SaleView> {
    const sale = await this.db.findOne(Sale, { where: { id, farmId } });
    if (!sale) throw new NotFoundException('Sale not found');
    return (await this.enrich(farmId, [sale]))[0];
  }

  async listSales(
    farmId: string,
    f: SaleFilters,
  ): Promise<{ items: SaleView[]; total: number }> {
    const qb = this.db
      .getRepository(Sale)
      .createQueryBuilder('s')
      .leftJoin('s.buyer', 'b')
      .where('s.farmId = :farmId', { farmId });
    if (!f.includeVoided)
      qb.andWhere('s.status = :st', { st: SaleStatus.CONFIRMED });
    if (f.from) qb.andWhere('s.saleDate >= :from', { from: f.from });
    if (f.to) qb.andWhere('s.saleDate <= :to', { to: f.to });
    if (f.category)
      qb.andWhere('s.category = :category', { category: f.category });
    if (f.buyerId) qb.andWhere('s.buyerId = :buyerId', { buyerId: f.buyerId });
    if (f.search) {
      const escaped = f.search.replace(/[\\%_]/g, (c) => `\\${c}`);
      qb.andWhere('(s.receiptNumber ILIKE :q OR b.name ILIKE :q)', {
        q: `%${escaped}%`,
      });
    }
    const [sales, total] = await qb
      .orderBy('s.saleDate', 'DESC')
      .addOrderBy('s.createdAt', 'DESC')
      .take(f.limit)
      .skip(f.offset)
      .getManyAndCount();
    return { items: await this.enrich(farmId, sales), total };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Update
  // ───────────────────────────────────────────────────────────────────────────

  async updateSale(
    farmId: string,
    userId: string,
    id: string,
    dto: UpdateSaleDto,
  ): Promise<SaleView> {
    const touched = Object.entries(dto)
      .filter(([, v]) => v !== undefined)
      .map(([k]) => k);
    if (touched.length === 0) return this.getSale(farmId, id);
    if (dto.expectedTotal !== undefined && dto.lines === undefined) {
      throw new BadRequestException(
        'expectedTotal can only be sent together with lines',
      );
    }

    await this.dataSource.transaction(async (tx) => {
      const sale = await this.lockSale(tx, farmId, id);
      if (sale.status === SaleStatus.VOIDED) {
        throw new ConflictException('This sale is voided and cannot be edited');
      }

      // Once the buyer has confirmed, the agreed terms are frozen. Notes stay
      // editable; anything else means void and record a new sale.
      const frozen = touched.filter((k) => k !== 'notes');
      if (frozen.length > 0 && (await this.isConfirmed(tx, farmId, id))) {
        throw new ConflictException(
          `The buyer has confirmed this sale, so its terms are locked (${frozen.join(', ')}). Void it with a reason and record a new sale instead.`,
        );
      }

      const before = await this.snapshot(tx, sale);

      if (dto.saleDate !== undefined) {
        sale.saleDate = checkedDate(dto.saleDate, 'saleDate');
        this.assertNotFuture(sale.saleDate, 'Sale date');
      }
      if (dto.category !== undefined) sale.category = dto.category;
      if (dto.notes !== undefined) sale.notes = dto.notes.trim() || null;

      const dueTouched = dto.dueDate !== undefined;
      if (dueTouched) {
        sale.dueDate = dto.dueDate ? checkedDate(dto.dueDate, 'dueDate') : null;
      }

      let newLines: ReturnType<typeof resolveLines>['lines'] | null = null;
      let owedAfterEdit = 0;
      if (dto.lines !== undefined) {
        const r = resolveLines(dto.lines, dto.expectedTotal);
        newLines = r.lines;
        sale.totalAmount = r.total;

        // A new total can never fall below what has already been paid, and
        // the terms follow what is paid against the new total.
        const summary = await this.requireSummary(farmId, id);
        const paid = paidSoFar(sale, summary);
        if (sale.totalAmount + 0.001 < paid) {
          throw new ConflictException(
            `KES ${paid} is already paid against this sale. Void the payments first, or enter a total of at least that amount.`,
          );
        }
        sale.terms = deriveTerms(sale.totalAmount, paid);
        owedAfterEdit = round2(sale.totalAmount - paid);
      }

      if (sale.terms === PaymentTerms.CASH) {
        if (dueTouched && sale.dueDate) {
          throw new BadRequestException('A fully paid sale has no due date.');
        }
        sale.dueDate = null;
      } else {
        if (!sale.buyerId) {
          // The buyer of a recorded sale is fixed, so the usual advice ("pick
          // the buyer") does not apply when editing.
          throw new BadRequestException(
            `This change would leave KES ${owedAfterEdit} unpaid, but the sale has no buyer to owe it. Keep the total at the amount already paid, or void this sale and record a new one with a buyer.`,
          );
        }
        if (!sale.dueDate) throw new BadRequestException(CREDIT_NEEDS_DUE_DATE);
      }
      if (sale.dueDate && sale.dueDate < sale.saleDate) {
        throw new BadRequestException('dueDate cannot be before saleDate');
      }

      if (newLines) await this.applyLines(tx, farmId, id, newLines);

      sale.revision += 1;
      sale.updatedBy = userId;
      await tx.save(sale);
      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: 'sale.update',
        entityId: id,
        before,
        after: await this.snapshot(tx, sale),
      });
    });

    await this.emitChanged(id);
    return this.getSale(farmId, id);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Void
  // ───────────────────────────────────────────────────────────────────────────

  /** Payments must be voided first, so cash history stays explicit. */
  async voidSale(
    farmId: string,
    userId: string,
    id: string,
    reason: string,
  ): Promise<SaleView> {
    await this.dataSource.transaction(async (tx) => {
      const sale = await this.lockSale(tx, farmId, id);
      if (sale.status === SaleStatus.VOIDED) {
        throw new ConflictException('This sale is already voided');
      }

      // Sale row is locked: Finance cannot record a payment against it until
      // this transaction ends, so what we read here cannot change under us.
      const summary = await this.requireSummary(farmId, id);
      const paid = paidSoFar(sale, summary);
      if (paid > 0) {
        throw new ConflictException(
          `KES ${paid} has been paid against this sale. Void its payments first.`,
        );
      }

      // Goods promised or delivered against this sale: those documents must be
      // cancelled or voided first, so stock and the sale cannot disagree.
      const open = await this.fulfilment.activeDispatches(farmId, id);
      if (open.length > 0) {
        throw new ConflictException(
          `This sale has dispatches (${open.map((d) => `${d.number} ${d.status.toLowerCase()}`).join(', ')}). Cancel or void them first.`,
        );
      }

      const before = await this.snapshot(tx, sale);
      sale.status = SaleStatus.VOIDED;
      sale.voidedAt = new Date();
      sale.voidedBy = userId;
      sale.voidReason = reason.trim();
      sale.revision += 1;
      sale.updatedBy = userId;
      await tx.save(sale);

      // A code still waiting to be entered is no longer valid for a voided sale.
      await tx.update(
        SaleAcknowledgement,
        { saleId: id, status: AckStatus.PENDING },
        {
          status: AckStatus.FAILED,
          failureReason: 'The sale was voided',
          codeHash: null,
        },
      );

      await this.audit(tx, {
        farmId,
        actorId: userId,
        action: 'sale.void',
        entityId: id,
        before,
        after: { voided: true },
        reason: sale.voidReason,
      });
    });

    await this.emitChanged(id);
    return this.getSale(farmId, id);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Payments (the money itself lives in Finance; Sales is the one front door)
  // ───────────────────────────────────────────────────────────────────────────

  async listPayments(
    farmId: string,
    saleId: string,
    includeVoided = false,
  ): Promise<SalePaymentView[]> {
    await this.assertSaleExists(farmId, saleId);
    return this.settlement.listPayments(farmId, saleId, { includeVoided });
  }

  /**
   * Records a later payment. Synchronous through Finance: if Finance cannot
   * take it, this fails, so a payment never looks recorded when it is not.
   */
  async recordPayment(
    farmId: string,
    userId: string,
    saleId: string,
    dto: RecordSalePaymentDto,
  ): Promise<{ payment: SalePaymentView; sale: SaleView }> {
    const sale = await this.assertSaleExists(farmId, saleId);
    if (sale.status === SaleStatus.VOIDED) {
      throw new ConflictException('This sale is voided and cannot be paid');
    }
    const paidDate = checkedDate(dto.paidDate, 'paidDate');
    this.assertNotFuture(paidDate, 'Payment date');
    const payment = await this.settlement.recordPayment(
      farmId,
      userId,
      saleId,
      {
        amount: dto.amount,
        paidDate,
        method: dto.method,
        reference: dto.reference?.trim() || undefined,
        notes: dto.notes?.trim() || undefined,
        clientRequestId: dto.clientRequestId,
      },
    );
    return { payment, sale: await this.getSale(farmId, saleId) };
  }

  async voidPayment(
    farmId: string,
    userId: string,
    saleId: string,
    paymentId: string,
    reason: string,
  ): Promise<SaleView> {
    await this.assertSaleExists(farmId, saleId);
    await this.settlement.voidPayment(
      farmId,
      userId,
      saleId,
      paymentId,
      reason.trim(),
    );
    return this.getSale(farmId, saleId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Used by Finance (Finance imports Sales, never the other way round)
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Finance calls this at the start of its own transaction before recording
   * or voiding a payment against a sale-backed entry. Taking the Sale row
   * lock here, before the revenue entry lock, is what serialises payments
   * against voids. Refuses voided sales.
   */
  async lockSaleForPayment(
    tx: EntityManager,
    farmId: string,
    saleId: string,
  ): Promise<Sale> {
    const sale = await this.lockSale(tx, farmId, saleId);
    if (sale.status === SaleStatus.VOIDED) {
      throw new ConflictException('This sale is voided and cannot be paid');
    }
    return sale;
  }

  /**
   * Finance calls this after applying a revision. Advances the posted marker
   * (never backwards) and drops the held "paid now" details, which Finance
   * has recorded by then.
   */
  async acknowledgeFinancePosted(
    saleId: string,
    revision: number,
  ): Promise<void> {
    await this.db
      .createQueryBuilder()
      .update(Sale)
      .set({
        financePostedRevision: () => 'GREATEST("financePostedRevision", :rev)',
        pendingPayment: null,
      })
      .where('id = :id', { id: saleId })
      .setParameter('rev', revision)
      .execute();
  }

  /**
   * Re-sends SaleChanged for every sale Finance has not caught up with. Run it
   * from the same scheduler the inventory replay uses, every minute or so.
   * Sales touched in the last 30 seconds are left alone: their live event is
   * probably still being processed.
   */
  async replayUnposted(limit = 100): Promise<number> {
    const stale = await this.db
      .getRepository(Sale)
      .createQueryBuilder('s')
      .select('s.id', 'id')
      .where('s.financePostedRevision < s.revision')
      .andWhere(`s.updatedAt < now() - interval '30 seconds'`)
      .orderBy('s.updatedAt', 'ASC')
      .limit(limit)
      .getRawMany<{ id: string }>();
    for (const { id } of stale) await this.emitChanged(id);
    return stale.length;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Internals
  // ───────────────────────────────────────────────────────────────────────────

  private async lockSale(
    tx: EntityManager,
    farmId: string,
    id: string,
  ): Promise<Sale> {
    const sale = await tx.findOne(Sale, {
      where: { id, farmId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  private async assertSaleExists(farmId: string, id: string): Promise<Sale> {
    const sale = await this.db.findOne(Sale, { where: { id, farmId } });
    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  private findByClientRequest(
    farmId: string,
    clientRequestId?: string,
  ): Promise<Sale | null> {
    if (!clientRequestId) return Promise.resolve(null);
    return this.db.findOne(Sale, { where: { farmId, clientRequestId } });
  }

  private async isConfirmed(
    m: EntityManager,
    farmId: string,
    saleId: string,
  ): Promise<boolean> {
    const n = await m.count(SaleAcknowledgement, {
      where: { farmId, saleId, status: AckStatus.CONFIRMED },
    });
    return n > 0;
  }

  /** Guards must not guess: if Finance cannot answer, the change is refused. */
  private async requireSummary(
    farmId: string,
    id: string,
  ): Promise<SaleSettlementSummary> {
    try {
      const s = (await this.settlement.summary(farmId, [id])).get(id);
      if (s) return s;
    } catch (err) {
      this.logger.warn(
        `Settlement check failed for sale ${id}: ${String(err)}`,
      );
    }
    throw new ServiceUnavailableException(
      'Could not check this sale’s payments with Finance. Try again shortly.',
    );
  }

  /** Read screens tolerate Finance being down: payment info is just missing. */
  private async softSummaries(
    farmId: string,
    ids: string[],
  ): Promise<Map<string, SaleSettlementSummary>> {
    try {
      return await this.settlement.summary(farmId, ids);
    } catch (err) {
      this.logger.warn(`Settlement summary unavailable: ${String(err)}`);
      return new Map();
    }
  }

  private async softFulfilment(
    farmId: string,
    ids: string[],
  ): Promise<Map<string, Map<string, number>> | null> {
    try {
      return await this.fulfilment.dispatchedBySale(farmId, ids);
    } catch (err) {
      this.logger.warn(`Fulfilment unavailable: ${String(err)}`);
      return null;
    }
  }

  /**
   * Replaces a sale's lines while keeping the identity of lines the caller
   * kept (by id), because dispatches point at sale line ids. Rules, so goods
   * already delivered stay consistent with what was sold:
   *  - a line with goods dispatched cannot be removed;
   *  - its quantity cannot drop below what has been dispatched;
   *  - its unit and stock item cannot change.
   * Everything else (price, description, new lines, unrelated lines) is free.
   */
  private async applyLines(
    tx: EntityManager,
    farmId: string,
    saleId: string,
    next: ResolvedSaleLine[],
  ): Promise<void> {
    const existing = await tx.find(SaleLine, { where: { saleId } });
    const byId = new Map(existing.map((l) => [l.id, l]));
    for (const l of next) {
      if (l.id && !byId.has(l.id)) {
        throw new BadRequestException(
          `Line ${l.position} does not belong to this sale`,
        );
      }
    }
    const kept = new Set(next.map((l) => l.id).filter((x): x is string => !!x));
    const removed = existing.filter((l) => !kept.has(l.id));

    const dispatched = (
      await this.fulfilment.dispatchedBySale(farmId, [saleId])
    ).get(saleId);
    for (const l of removed) {
      if ((dispatched?.get(l.id) ?? 0) > QTY_TOLERANCE) {
        throw new ConflictException(
          `Goods have already been dispatched for "${l.description}", so that line cannot be removed.`,
        );
      }
    }
    for (const l of next) {
      const old = l.id ? byId.get(l.id) : undefined;
      const out = old ? (dispatched?.get(old.id) ?? 0) : 0;
      if (!old || out <= QTY_TOLERANCE) continue;
      if (
        l.unit !== old.unit ||
        (l.stockItemId ?? null) !== (old.stockItemId ?? null)
      ) {
        throw new ConflictException(
          `"${old.description}" has goods dispatched, so its unit and item cannot change.`,
        );
      }
      if (l.quantity + QTY_TOLERANCE < out) {
        throw new ConflictException(
          `${out} ${old.unit} of "${old.description}" have already been dispatched, so the quantity cannot go below that.`,
        );
      }
    }

    if (removed.length > 0)
      await tx.delete(
        SaleLine,
        removed.map((l) => l.id),
      );
    // Park the surviving lines out of the way so positions can be rewritten
    // without tripping the unique (saleId, position) index.
    await tx.query(
      `UPDATE sale_lines SET "position" = -"position" - 1000 WHERE "saleId" = $1`,
      [saleId],
    );
    for (const { id: lineId, ...fields } of next) {
      if (lineId) await tx.update(SaleLine, lineId, fields);
      else await tx.save(tx.create(SaleLine, { saleId, ...fields }));
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Used by Dispatch (Dispatch imports Sales, never the other way round)
  // ───────────────────────────────────────────────────────────────────────────

  /** A sale as Dispatch needs it, without locking. Throws if it does not exist in this farm. */
  async getSaleForDispatch(
    farmId: string,
    saleId: string,
  ): Promise<SaleForDispatch> {
    return this.forDispatch(
      this.db,
      farmId,
      await this.assertSaleExists(farmId, saleId),
    );
  }

  /**
   * Dispatch calls this first in its own transaction when it releases goods
   * for a sale. Taking the Sale row lock serialises dispatches of the same
   * sale (so over-delivery is judged on the true total) and serialises them
   * against a sale void. Refuses voided sales.
   */
  async lockSaleForDispatch(
    tx: EntityManager,
    farmId: string,
    saleId: string,
  ): Promise<SaleForDispatch> {
    const sale = await this.lockSale(tx, farmId, saleId);
    if (sale.status === SaleStatus.VOIDED) {
      throw new ConflictException(
        'This sale is voided, so goods cannot be dispatched for it',
      );
    }
    return this.forDispatch(tx, farmId, sale);
  }

  /** Lock without the voided check: used when Dispatch reverses a dispatch. */
  async lockSaleRow(
    tx: EntityManager,
    farmId: string,
    saleId: string,
  ): Promise<void> {
    await this.lockSale(tx, farmId, saleId);
  }

  private async forDispatch(
    m: EntityManager,
    farmId: string,
    sale: Sale,
  ): Promise<SaleForDispatch> {
    const [lines, buyer] = await Promise.all([
      m.find(SaleLine, {
        where: { saleId: sale.id },
        order: { position: 'ASC' },
      }),
      sale.buyerId
        ? m.findOne(Buyer, { where: { id: sale.buyerId, farmId } })
        : Promise.resolve(null),
    ]);
    return {
      id: sale.id,
      status: sale.status,
      receiptNumber: sale.receiptNumber,
      buyerId: sale.buyerId,
      buyerName: buyer?.name ?? null,
      buyerPhone: buyer?.phoneNumber ?? null,
      lines: lines.map((l) => ({
        id: l.id,
        position: l.position,
        description: l.description,
        quantity: l.quantity,
        unit: l.unit,
        stockItemId: l.stockItemId,
      })),
    };
  }

  private async enrich(farmId: string, sales: Sale[]): Promise<SaleView[]> {
    if (sales.length === 0) return [];
    const ids = sales.map((s) => s.id);
    const buyerIds = [
      ...new Set(sales.map((s) => s.buyerId).filter((b): b is string => !!b)),
    ];

    const [lines, buyers, confirmed, summaries, dispatched] = await Promise.all(
      [
        this.db.find(SaleLine, {
          where: { saleId: In(ids) },
          order: { position: 'ASC' },
        }),
        buyerIds.length
          ? this.db.find(Buyer, { where: { id: In(buyerIds), farmId } })
          : Promise.resolve([] as Buyer[]),
        this.db.find(SaleAcknowledgement, {
          select: { saleId: true },
          where: { farmId, saleId: In(ids), status: AckStatus.CONFIRMED },
        }),
        this.softSummaries(farmId, ids),
        this.softFulfilment(farmId, ids),
      ],
    );

    const linesBySale = new Map<string, SaleLine[]>();
    for (const l of lines) {
      const list = linesBySale.get(l.saleId) ?? [];
      list.push(l);
      linesBySale.set(l.saleId, list);
    }
    const buyerName = new Map(buyers.map((b) => [b.id, b.name]));
    const lockedIds = new Set(confirmed.map((a) => a.saleId));

    return sales.map((s) => ({
      ...s,
      lines: linesBySale.get(s.id) ?? [],
      buyerName: s.buyerId ? (buyerName.get(s.buyerId) ?? null) : null,
      termsLocked: lockedIds.has(s.id),
      settlement: summaries.get(s.id) ?? null,
      fulfilment: dispatched
        ? computeFulfilment(linesBySale.get(s.id) ?? [], dispatched.get(s.id))
        : null,
    })) as SaleView[];
  }

  private async emitChanged(saleId: string): Promise<void> {
    try {
      const sale = await this.db.findOne(Sale, { where: { id: saleId } });
      if (!sale) return;
      const [lines, buyer] = await Promise.all([
        this.db.find(SaleLine, {
          where: { saleId },
          order: { position: 'ASC' },
        }),
        sale.buyerId
          ? this.db.findOne(Buyer, { where: { id: sale.buyerId } })
          : Promise.resolve(null),
      ]);
      const payload: SaleChangedPayload = {
        saleId: sale.id,
        farmId: sale.farmId,
        revision: sale.revision,
        status: sale.status,
        voidReason: sale.voidReason,
        receiptNumber: sale.receiptNumber,
        saleDate: sale.saleDate,
        dueDate: sale.dueDate,
        category: sale.category,
        terms: sale.terms,
        buyerId: sale.buyerId,
        buyerName: buyer?.name ?? null,
        totalAmount: sale.totalAmount,
        lines: lines.map((l) => ({
          id: l.id,
          position: l.position,
          description: l.description,
          stockItemId: l.stockItemId,
          quantity: l.quantity,
          unit: l.unit,
          unitPrice: l.unitPrice,
          lineTotal: l.lineTotal,
        })),
        initialPayment: sale.pendingPayment
          ? {
              method: sale.pendingPayment.method,
              amount: sale.pendingPayment.amount,
              paidDate: sale.pendingPayment.paidDate,
              reference: sale.pendingPayment.reference,
            }
          : null,
        recordedBy: sale.recordedBy,
      };
      this.events.emit(SalesEvents.SALE_CHANGED, payload);
    } catch (err) {
      // The sale is saved; the replay sweep will re-send it.
      this.logger.error(
        `Failed to announce sale ${saleId}`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }

  private async snapshot(
    m: EntityManager,
    sale: Sale,
  ): Promise<Record<string, unknown>> {
    const lines = await m.find(SaleLine, {
      where: { saleId: sale.id },
      order: { position: 'ASC' },
    });
    return {
      receiptNumber: sale.receiptNumber,
      saleDate: sale.saleDate,
      category: sale.category,
      terms: sale.terms,
      dueDate: sale.dueDate,
      buyerId: sale.buyerId,
      totalAmount: sale.totalAmount,
      notes: sale.notes,
      lines: lines.map((l) => ({
        id: l.id,
        description: l.description,
        stockItemId: l.stockItemId,
        quantity: l.quantity,
        unit: l.unit,
        unitPrice: l.unitPrice,
        lineTotal: l.lineTotal,
      })),
    };
  }

  private async audit(
    tx: EntityManager,
    a: {
      farmId: string;
      actorId: string | null;
      action: string;
      entityId: string | null;
      before?: Record<string, unknown> | null;
      after?: Record<string, unknown> | null;
      reason?: string | null;
    },
  ): Promise<void> {
    await tx.save(
      tx.create(SalesAuditLog, {
        farmId: a.farmId,
        actorId: a.actorId,
        action: a.action,
        entityType: 'sale',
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
