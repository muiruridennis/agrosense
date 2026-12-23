import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';

import { Dispatch } from '../entities/dispatch.entity';
import { DispatchLine } from '../entities/dispatch-line.entity';
import {
  DispatchAuditAction,
  DispatchAuthorizationReason,
  DispatchPurpose,
  DispatchReceiptStatus,
  DispatchStatus,
} from '../enums/dispatch.enums';
import { SalesGateway } from '../integrations/sales.gateway';
import type { SaleForDispatch } from '../integrations/sales.gateway';
import { StockGateway } from '../integrations/stock.gateway';
import type {
  CancelDispatchInput,
  CreateDispatchInput,
  CreateDispatchLineInput,
  DispatchFilters,
  ReceiptInput,
  StockCheckLine,
  UpdateDispatchInput,
  VoidDispatchInput,
} from '../interfaces/dispatch.types';
import { decideAuthorization } from '../utils/dispatch-authorization';
import type { AuthorizationDecision } from '../utils/dispatch-authorization';
import { round3, sameQuantity, toStockQuantity } from '../utils/dispatch-units';
import { checkedDate, clean, isUniqueViolation, isUuid, todayISO } from '../utils/dispatch.utils';
import { DispatchAuditService } from './dispatch-audit.service';
import { DispatchFulfilmentService } from './dispatch-fulfilment.service';
import { DispatchNumberService } from './dispatch-number.service';

export type DispatchView = Dispatch & { stockCheck?: StockCheckLine[] };

interface ResolvedLine {
  position: number;
  stockItemId: string;
  saleLineId: string | null;
  productNameSnapshot: string;
  unitSnapshot: string;
  quantity: number;
  saleQuantity: number | null;
  saleUnitSnapshot: string | null;
  notes: string | null;
}

const MAX_LINES = 50;

/**
 * Goods leaving the farm.
 *
 *   DRAFT -> READY -> DISPATCHED -> (VOIDED)
 *      \________\-> CANCELLED
 *
 * Rules enforced here:
 *  - the client says WHAT and HOW MUCH; the server works out item names, units
 *    and the physical quantity of a sale line (20 trays = 600 pieces), so none
 *    of it can be misstated;
 *  - a SALE dispatch delivers lines of one sale; every other purpose needs a
 *    manager's authorization, and so does sending more than was sold;
 *  - releasing goods issues the stock from Inventory in the SAME transaction.
 *    If there is not enough, nothing is released. Inventory's per-item lock is
 *    what stops two workers issuing the same stock;
 *  - locks are always taken in this order: Sale row, Dispatch row, Inventory
 *    stock rows (by item id). Nothing takes them the other way round;
 *  - a released dispatch is reversed only by voiding it, which restores the
 *    exact stock lots.
 */
@Injectable()
export class DispatchService {
  private readonly logger = new Logger(DispatchService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly numbers: DispatchNumberService,
    private readonly audit: DispatchAuditService,
    private readonly fulfilment: DispatchFulfilmentService,
    private readonly sales: SalesGateway,
    private readonly stock: StockGateway,
  ) {}

  // ───────────────────────────────────────────────────────────────────────────
  // Create and edit a draft
  // ───────────────────────────────────────────────────────────────────────────

  async createDraft(input: CreateDispatchInput): Promise<DispatchView> {
    const { farmId, actorId } = input;
    if (input.clientRequestId) {
      if (!isUuid(input.clientRequestId)) throw new BadRequestException('clientRequestId must be a UUID');
      const existing = await this.dataSource.manager.findOne(Dispatch, {
        where: { farmId, clientRequestId: input.clientRequestId },
      });
      if (existing) return this.getById(farmId, existing.id);
    }

    const dispatchDate = checkedDate(input.dispatchDate, 'dispatchDate');
    const { sale, lines } = await this.resolve(farmId, input.purpose, input.saleId ?? null, input.lines);

    let id: string;
    try {
      id = await this.dataSource.transaction(async (m) => {
        const number = await this.numbers.generate(m, farmId);
        const auth = await this.authorizationFor(m, farmId, input.purpose, sale, lines);
        const d = await m.save(
          Dispatch,
          m.create(Dispatch, {
            farmId,
            dispatchNumber: number,
            dispatchDate,
            purpose: input.purpose,
            status: DispatchStatus.DRAFT,
            saleId: sale?.id ?? null,
            saleReceiptNumber: sale?.receiptNumber ?? null,
            recipientName: clean(input.recipientName) ?? sale?.buyerName ?? null,
            recipientPhone: clean(input.recipientPhone) ?? sale?.buyerPhone ?? null,
            destinationLocation: clean(input.destinationLocation),
            notes: clean(input.notes),
            preparedBy: actorId,
            authorizationRequired: auth.required,
            authorizationReason: auth.reason,
            clientRequestId: input.clientRequestId ?? null,
          }),
        );
        await m.save(DispatchLine, lines.map((l) => m.create(DispatchLine, { dispatchId: d.id, ...l })));
        await this.audit.record(m, {
          farmId,
          dispatchId: d.id,
          action: DispatchAuditAction.CREATED,
          actorId,
          metadata: { dispatchNumber: number, purpose: d.purpose, saleId: d.saleId, lineCount: lines.length },
        });
        return d.id;
      });
    } catch (err) {
      if (isUniqueViolation(err) && input.clientRequestId) {
        const raced = await this.dataSource.manager.findOne(Dispatch, {
          where: { farmId, clientRequestId: input.clientRequestId },
        });
        if (raced) return this.getById(farmId, raced.id);
      }
      throw err;
    }
    return this.getById(farmId, id);
  }

  async updateDraft(
    farmId: string,
    dispatchId: string,
    actorId: string,
    input: UpdateDispatchInput,
  ): Promise<DispatchView> {
    const has = (k: keyof UpdateDispatchInput) => Object.prototype.hasOwnProperty.call(input, k) && input[k] !== undefined;

    await this.dataSource.transaction(async (m) => {
      const d = await this.lockDispatch(m, farmId, dispatchId);
      this.assertStatus(d, [DispatchStatus.DRAFT], 'Only a draft can be edited');
      const before = this.snapshot(d);

      const purpose = has('purpose') ? (input.purpose as DispatchPurpose) : d.purpose;
      const saleId = has('saleId') ? (input.saleId ?? null) : d.saleId;
      const structuralChange = purpose !== d.purpose || saleId !== d.saleId;
      if (structuralChange && !has('lines')) {
        throw new BadRequestException('Send the lines again when the purpose or the sale changes');
      }

      if (has('dispatchDate')) d.dispatchDate = checkedDate(input.dispatchDate as string, 'dispatchDate');
      if (has('recipientName')) d.recipientName = clean(input.recipientName);
      if (has('recipientPhone')) d.recipientPhone = clean(input.recipientPhone);
      if (has('destinationLocation')) d.destinationLocation = clean(input.destinationLocation);
      if (has('notes')) d.notes = clean(input.notes);
      d.purpose = purpose;

      let sale: SaleForDispatch | null = null;
      let lines: ResolvedLine[];
      if (has('lines')) {
        const r = await this.resolve(farmId, purpose, saleId, input.lines as CreateDispatchLineInput[]);
        sale = r.sale;
        lines = r.lines;
        await m.delete(DispatchLine, { dispatchId });
        await m.save(DispatchLine, lines.map((l) => m.create(DispatchLine, { dispatchId, ...l })));
        d.saleId = sale?.id ?? null;
        d.saleReceiptNumber = sale?.receiptNumber ?? null;
        // The buyer is only a default: a recipient someone already typed stays.
        if (sale) {
          d.recipientName = clean(d.recipientName) ?? sale.buyerName;
          d.recipientPhone = clean(d.recipientPhone) ?? sale.buyerPhone;
        }
      } else {
        sale = d.saleId ? await this.sales.getSale(farmId, d.saleId) : null;
        lines = await m.find(DispatchLine, { where: { dispatchId }, order: { position: 'ASC' } });
      }

      const auth = await this.authorizationFor(m, farmId, d.purpose, sale, lines);
      d.authorizationRequired = auth.required;
      d.authorizationReason = auth.reason;
      await m.save(d);

      const after = this.snapshot(d);
      await this.audit.record(m, {
        farmId,
        dispatchId,
        action: DispatchAuditAction.UPDATED,
        actorId,
        changes: { before, after, linesReplaced: has('lines') },
      });
    });
    return this.getById(farmId, dispatchId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Ready, authorize
  // ───────────────────────────────────────────────────────────────────────────

  /** Checks the draft against the sale and stock items as they are now, then freezes it. */
  async markReady(farmId: string, dispatchId: string, actorId: string): Promise<DispatchView> {
    await this.dataSource.transaction(async (m) => {
      const d = await this.lockDispatch(m, farmId, dispatchId);
      this.assertStatus(d, [DispatchStatus.DRAFT], 'Only a draft can be marked ready');
      if (!clean(d.recipientName)) {
        throw new BadRequestException('Enter who is receiving the goods before marking this ready');
      }
      const stored = await m.find(DispatchLine, { where: { dispatchId }, order: { position: 'ASC' } });
      const { sale, lines } = await this.resolve(farmId, d.purpose, d.saleId, stored.map((l) => this.asInput(l)));

      await m.delete(DispatchLine, { dispatchId });
      await m.save(DispatchLine, lines.map((l) => m.create(DispatchLine, { dispatchId, ...l })));

      const auth = await this.authorizationFor(m, farmId, d.purpose, sale, lines);
      d.authorizationRequired = auth.required;
      d.authorizationReason = auth.reason;
      d.status = DispatchStatus.READY;
      d.readyAt = new Date();
      await m.save(d);
      await this.audit.record(m, {
        farmId,
        dispatchId,
        action: DispatchAuditAction.MARKED_READY,
        actorId,
        metadata: { authorizationRequired: auth.required, authorizationReason: auth.reason },
      });
    });
    return this.getById(farmId, dispatchId);
  }

  /** A manager approves a dispatch that needs it (non-sale purpose, or over-delivery). */
  async authorize(farmId: string, dispatchId: string, actorId: string): Promise<DispatchView> {
    await this.dataSource.transaction(async (m) => {
      const d = await this.lockDispatch(m, farmId, dispatchId);
      this.assertStatus(d, [DispatchStatus.READY], 'Only a ready dispatch can be authorized');
      if (!d.authorizationRequired || d.authorizedAt) return; // nothing to do: safe to repeat
      d.authorizedBy = actorId;
      d.authorizedAt = new Date();
      await m.save(d);
      await this.audit.record(m, {
        farmId,
        dispatchId,
        action: DispatchAuditAction.AUTHORIZED,
        actorId,
        metadata: { reason: d.authorizationReason },
      });
    });
    return this.getById(farmId, dispatchId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Release: the goods leave and the stock is issued, together
  // ───────────────────────────────────────────────────────────────────────────

  async dispatch(farmId: string, dispatchId: string, actorId: string): Promise<DispatchView> {
    const probe = await this.requireDispatch(this.dataSource.manager, farmId, dispatchId);
    if (probe.status === DispatchStatus.DISPATCHED) return this.getById(farmId, dispatchId); // a retry
    this.assertStatus(probe, [DispatchStatus.READY], 'Only a ready dispatch can be released');

    const committed: { m: EntityManager | null } = { m: null };
    try {
      await this.dataSource.transaction(async (m) => {
        committed.m = m;
        // 1. Sale row first (serialises dispatches of the same sale and sale voids).
        const sale = probe.saleId ? await this.sales.lockForDispatch(m, farmId, probe.saleId) : null;
        // 2. Then this dispatch.
        const d = await this.lockDispatch(m, farmId, dispatchId);
        if (d.status === DispatchStatus.DISPATCHED) return; // another request got there first
        this.assertStatus(d, [DispatchStatus.READY], 'Only a ready dispatch can be released');

        const stored = await m.find(DispatchLine, { where: { dispatchId }, order: { position: 'ASC' } });
        // The sale and the stock items are re-checked now, with the sale locked.
        const { lines } = await this.resolve(farmId, d.purpose, d.saleId, stored.map((l) => this.asInput(l)), sale);
        for (let i = 0; i < lines.length; i++) {
          if (!sameQuantity(lines[i].quantity, stored[i].quantity)) {
            throw new ConflictException(
              'The sale or a stock item changed after this dispatch was prepared. Cancel it and prepare a new one.',
            );
          }
        }

        // Over-delivery is judged on the true total, now that the sale is locked.
        const auth = await this.authorizationFor(m, farmId, d.purpose, sale, lines, dispatchId);
        if (auth.required && !d.authorizedAt) {
          throw new ConflictException(
            auth.reason === DispatchAuthorizationReason.OVER_DELIVERY
              ? 'This sends more than was sold, so a manager must authorize it first.'
              : 'A manager must authorize this dispatch before it is released.',
          );
        }

        // 3. Stock last: Inventory takes its per-item locks and either issues
        //    everything or throws, which undoes everything above.
        const now = new Date();
        await this.stock.issue(m, {
          farmId,
          dispatchId,
          dispatchNumber: d.dispatchNumber,
          userId: actorId,
          date: todayISO(now),
          lines: lines.map((l) => ({ itemId: l.stockItemId, quantity: l.quantity })),
        });

        d.authorizationRequired = auth.required;
        d.authorizationReason = auth.reason;
        d.status = DispatchStatus.DISPATCHED;
        d.dispatchedAt = now;
        d.dispatchedBy = actorId;
        d.receiptStatus = DispatchReceiptStatus.PENDING;
        await m.save(d);
        await this.audit.record(m, {
          farmId,
          dispatchId,
          action: DispatchAuditAction.DISPATCHED,
          actorId,
          metadata: {
            lines: lines.map((l) => ({ stockItemId: l.stockItemId, name: l.productNameSnapshot, quantity: l.quantity, unit: l.unitSnapshot })),
            authorizedBy: d.authorizedBy,
          },
        });
      });
    } finally {
      // Tell the rest of the system what Inventory did (stock changed, finance
      // posting). If the transaction rolled back there is nothing queued.
      if (committed.m) await this.flush(committed.m);
    }
    return this.getById(farmId, dispatchId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Cancel (before release) and void (after)
  // ───────────────────────────────────────────────────────────────────────────

  async cancel(input: CancelDispatchInput): Promise<DispatchView> {
    const reason = this.requireReason(input.reason);
    await this.dataSource.transaction(async (m) => {
      const d = await this.lockDispatch(m, input.farmId, input.dispatchId);
      this.assertStatus(d, [DispatchStatus.DRAFT, DispatchStatus.READY], 'Only a draft or ready dispatch can be cancelled. A released one is voided.');
      d.status = DispatchStatus.CANCELLED;
      d.cancelledAt = new Date();
      d.cancelledBy = input.actorId;
      d.cancellationReason = reason;
      await m.save(d);
      await this.audit.record(m, { farmId: input.farmId, dispatchId: d.id, action: DispatchAuditAction.CANCELLED, actorId: input.actorId, reason });
    });
    return this.getById(input.farmId, input.dispatchId);
  }

  /** Reverses a released dispatch: the stock goes back into the exact lots it came from. */
  async void(input: VoidDispatchInput): Promise<DispatchView> {
    const reason = this.requireReason(input.reason);
    const probe = await this.requireDispatch(this.dataSource.manager, input.farmId, input.dispatchId);
    this.assertStatus(probe, [DispatchStatus.DISPATCHED], 'Only a released dispatch can be voided');

    const committed: { m: EntityManager | null } = { m: null };
    try {
      await this.dataSource.transaction(async (m) => {
        committed.m = m;
        if (probe.saleId) await this.sales.lockRow(m, input.farmId, probe.saleId);
        const d = await this.lockDispatch(m, input.farmId, input.dispatchId);
        this.assertStatus(d, [DispatchStatus.DISPATCHED], 'Only a released dispatch can be voided');
        await this.stock.reverse(m, { farmId: input.farmId, dispatchId: d.id, userId: input.actorId, reason: `Dispatch ${d.dispatchNumber} voided: ${reason}` });
        d.status = DispatchStatus.VOIDED;
        d.voidedAt = new Date();
        d.voidedBy = input.actorId;
        d.voidReason = reason;
        await m.save(d);
        await this.audit.record(m, { farmId: input.farmId, dispatchId: d.id, action: DispatchAuditAction.VOIDED, actorId: input.actorId, reason });
      });
    } finally {
      if (committed.m) await this.flush(committed.m);
    }
    return this.getById(input.farmId, input.dispatchId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Receipt
  // ───────────────────────────────────────────────────────────────────────────

  async confirmReceipt(farmId: string, dispatchId: string, actorId: string, input: ReceiptInput): Promise<DispatchView> {
    const name = clean(input.receivedByName);
    if (!name) throw new BadRequestException('Enter who received the goods');
    await this.recordReceipt(farmId, dispatchId, actorId, DispatchReceiptStatus.RECEIVED, {
      ...input,
      receivedByName: name,
    });
    return this.getById(farmId, dispatchId);
  }

  async disputeReceipt(farmId: string, dispatchId: string, actorId: string, input: ReceiptInput): Promise<DispatchView> {
    if (!clean(input.notes)) throw new BadRequestException('Say what is wrong with the delivery');
    await this.recordReceipt(farmId, dispatchId, actorId, DispatchReceiptStatus.DISPUTED, input);
    return this.getById(farmId, dispatchId);
  }

  private async recordReceipt(
    farmId: string,
    dispatchId: string,
    actorId: string,
    status: DispatchReceiptStatus,
    input: ReceiptInput,
  ): Promise<void> {
    await this.dataSource.transaction(async (m) => {
      const d = await this.lockDispatch(m, farmId, dispatchId);
      this.assertStatus(d, [DispatchStatus.DISPATCHED], 'Only a released dispatch can be received or disputed');
      d.receiptStatus = status;
      d.receivedAt = new Date();
      d.receivedByName = clean(input.receivedByName) ?? d.receivedByName;
      d.receivedByPhone = clean(input.receivedByPhone) ?? d.receivedByPhone;
      d.receiptNotes = clean(input.notes);
      await m.save(d);
      await this.audit.record(m, {
        farmId,
        dispatchId,
        action: status === DispatchReceiptStatus.RECEIVED ? DispatchAuditAction.RECEIPT_CONFIRMED : DispatchAuditAction.RECEIPT_DISPUTED,
        actorId,
        reason: clean(input.notes)?.slice(0, 300) ?? null,
      });
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Reads
  // ───────────────────────────────────────────────────────────────────────────

  async getById(farmId: string, dispatchId: string): Promise<DispatchView> {
    const d = await this.dataSource.manager.findOne(Dispatch, { where: { id: dispatchId, farmId } });
    if (!d) throw new NotFoundException('Dispatch not found');
    d.lines = await this.dataSource.manager.find(DispatchLine, { where: { dispatchId }, order: { position: 'ASC' } });
    const view: DispatchView = d;
    if (d.status === DispatchStatus.READY) view.stockCheck = await this.stockCheck(farmId, d.lines);
    return view;
  }

  async list(farmId: string, f: DispatchFilters): Promise<{ items: Dispatch[]; total: number }> {
    const qb = this.dataSource.getRepository(Dispatch).createQueryBuilder('d').where('d.farmId = :farmId', { farmId });
    if (f.status) qb.andWhere('d.status = :status', { status: f.status });
    if (f.purpose) qb.andWhere('d.purpose = :purpose', { purpose: f.purpose });
    if (f.saleId) qb.andWhere('d.saleId = :saleId', { saleId: f.saleId });
    if (f.from) qb.andWhere('d.dispatchDate >= :from', { from: f.from });
    if (f.to) qb.andWhere('d.dispatchDate <= :to', { to: f.to });
    if (f.search) {
      const q = `%${f.search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      qb.andWhere('(d.dispatchNumber ILIKE :q OR d.recipientName ILIKE :q OR d.saleReceiptNumber ILIKE :q)', { q });
    }
    const [items, total] = await qb
      .orderBy('d.dispatchDate', 'DESC')
      .addOrderBy('d.createdAt', 'DESC')
      .take(f.limit)
      .skip(f.offset)
      .getManyAndCount();
    if (items.length > 0) {
      const lines = await this.dataSource.manager.find(DispatchLine, {
        where: { dispatchId: In(items.map((i) => i.id)) },
        order: { position: 'ASC' },
      });
      for (const it of items) it.lines = lines.filter((l) => l.dispatchId === it.id);
    }
    return { items, total };
  }

  async history(farmId: string, dispatchId: string) {
    await this.requireDispatch(this.dataSource.manager, farmId, dispatchId);
    return this.dataSource.query(
      `SELECT id, action, "actorId", reason, changes, metadata, "createdAt"
         FROM dispatch_audit_logs WHERE "farmId" = $1 AND "dispatchId" = $2 ORDER BY "createdAt", id`,
      [farmId, dispatchId],
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Internals
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Turns what the client asked for into saved lines, checking the sale and
   * the stock items on the way. `lockedSale` is passed when the caller already
   * holds the sale's lock.
   */
  private async resolve(
    farmId: string,
    purpose: DispatchPurpose,
    saleId: string | null,
    raw: CreateDispatchLineInput[],
    lockedSale?: SaleForDispatch | null,
  ): Promise<{ sale: SaleForDispatch | null; lines: ResolvedLine[] }> {
    if (!Object.values(DispatchPurpose).includes(purpose)) {
      throw new BadRequestException(`purpose must be one of: ${Object.values(DispatchPurpose).join(', ')}`);
    }
    if (purpose === DispatchPurpose.SALE) {
      if (!saleId) throw new BadRequestException('A sale dispatch needs the sale it delivers');
    } else if (saleId) {
      throw new BadRequestException('Only a sale dispatch can point at a sale');
    }
    if (!Array.isArray(raw) || raw.length === 0) throw new BadRequestException('A dispatch needs at least one line');
    if (raw.length > MAX_LINES) throw new BadRequestException(`A dispatch can have at most ${MAX_LINES} lines`);

    const sale = saleId ? (lockedSale ?? (await this.sales.getSale(farmId, saleId))) : null;
    if (sale && sale.status === 'voided') throw new ConflictException('This sale is voided, so goods cannot be dispatched for it');
    const saleLines = new Map((sale?.lines ?? []).map((l) => [l.id, l]));
    const items = new Map<string, NonNullable<Awaited<ReturnType<StockGateway['describeItem']>>>>();

    const out: ResolvedLine[] = [];
    for (let i = 0; i < raw.length; i++) {
      const n = i + 1;
      const r = raw[i];
      let stockItemId = r.stockItemId ?? null;
      let saleLine: SaleForDispatch['lines'][number] | null = null;

      if (sale) {
        if (!r.saleLineId) throw new BadRequestException(`Line ${n}: choose which sale line this delivers`);
        saleLine = saleLines.get(r.saleLineId) ?? null;
        if (!saleLine) throw new BadRequestException(`Line ${n}: that line is not part of this sale`);
        if (saleLine.stockItemId) {
          if (stockItemId && stockItemId !== saleLine.stockItemId) {
            throw new BadRequestException(`Line ${n}: this sale line sells a different stock item`);
          }
          stockItemId = saleLine.stockItemId;
        }
        if (!(Number(r.saleQuantity) > 0)) {
          throw new BadRequestException(`Line ${n}: enter how much of the sale line is being delivered`);
        }
      } else {
        if (r.saleLineId || (r.saleQuantity !== undefined && r.saleQuantity !== null)) {
          throw new BadRequestException(`Line ${n}: only a sale dispatch delivers sale lines`);
        }
        if (!(Number(r.quantity) > 0)) throw new BadRequestException(`Line ${n}: quantity must be greater than zero`);
      }
      if (!stockItemId) throw new BadRequestException(`Line ${n}: choose the stock item to take this from`);
      if (!isUuid(stockItemId)) throw new BadRequestException(`Line ${n}: stockItemId is not valid`);

      let item = items.get(stockItemId);
      if (!item) {
        const found = await this.stock.describeItem(farmId, stockItemId);
        if (!found) throw new BadRequestException(`Line ${n}: that stock item does not exist in this farm`);
        item = found;
        items.set(stockItemId, found);
      }
      if (!item.isActive) throw new BadRequestException(`Line ${n}: ${item.name} is no longer active`);

      let quantity: number;
      if (saleLine) {
        quantity = toStockQuantity(Number(r.saleQuantity), saleLine.unit, item.unit);
        if (r.quantity !== undefined && r.quantity !== null && !sameQuantity(Number(r.quantity), quantity)) {
          throw new BadRequestException(
            `Line ${n}: ${r.saleQuantity} ${saleLine.unit} is ${quantity} ${item.unit}, not ${r.quantity}`,
          );
        }
      } else {
        quantity = round3(Number(r.quantity));
      }
      if (!(quantity > 0)) throw new BadRequestException(`Line ${n}: quantity must be greater than zero`);

      out.push({
        position: n,
        stockItemId,
        saleLineId: saleLine?.id ?? null,
        productNameSnapshot: item.name.slice(0, 150),
        unitSnapshot: item.unit,
        quantity,
        saleQuantity: saleLine ? round3(Number(r.saleQuantity)) : null,
        saleUnitSnapshot: saleLine?.unit ?? null,
        notes: clean(r.notes)?.slice(0, 300) ?? null,
      });
    }
    return { sale, lines: out };
  }

  private async authorizationFor(
    m: EntityManager,
    farmId: string,
    purpose: DispatchPurpose,
    sale: SaleForDispatch | null,
    lines: { saleLineId: string | null; saleQuantity: number | null }[],
    excludeDispatchId?: string,
  ): Promise<AuthorizationDecision> {
    const already = sale ? await this.fulfilment.dispatchedByLine(m, farmId, sale.id, excludeDispatchId) : new Map<string, number>();
    return decideAuthorization({
      purpose,
      lines,
      sold: new Map((sale?.lines ?? []).map((l) => [l.id, l.quantity])),
      alreadyDispatched: already,
    });
  }

  private asInput(l: DispatchLine): CreateDispatchLineInput {
    return {
      stockItemId: l.stockItemId,
      saleLineId: l.saleLineId,
      quantity: l.saleLineId ? null : l.quantity,
      saleQuantity: l.saleQuantity,
      notes: l.notes,
    };
  }

  private async stockCheck(farmId: string, lines: DispatchLine[]): Promise<StockCheckLine[]> {
    const requested = new Map<string, number>();
    for (const l of lines) requested.set(l.stockItemId, (requested.get(l.stockItemId) ?? 0) + l.quantity);
    const out: StockCheckLine[] = [];
    for (const [id, qty] of requested) {
      try {
        const item = await this.stock.describeItem(farmId, id);
        if (!item) continue;
        out.push({ stockItemId: id, name: item.name, unit: item.unit, requested: round3(qty), available: item.onHand, sufficient: item.onHand + 0.0005 >= qty });
      } catch (err) {
        this.logger.warn(`Stock check unavailable for ${id}: ${String(err)}`);
      }
    }
    return out;
  }

  private async flush(m: EntityManager): Promise<void> {
    try {
      await this.stock.afterCommit(m);
    } catch (err) {
      // The dispatch is committed; Inventory's own replay sweep covers finance posting.
      this.logger.error('Failed to publish inventory events after a dispatch', err instanceof Error ? err.stack : String(err));
    }
  }

  private async lockDispatch(m: EntityManager, farmId: string, id: string): Promise<Dispatch> {
    const d = await m.findOne(Dispatch, { where: { id, farmId }, lock: { mode: 'pessimistic_write' } });
    if (!d) throw new NotFoundException('Dispatch not found');
    return d;
  }

  private async requireDispatch(m: EntityManager, farmId: string, id: string): Promise<Dispatch> {
    const d = await m.findOne(Dispatch, { where: { id, farmId } });
    if (!d) throw new NotFoundException('Dispatch not found');
    return d;
  }

  private assertStatus(d: Dispatch, allowed: DispatchStatus[], message: string): void {
    if (!allowed.includes(d.status)) {
      throw new ConflictException(`${message} (this one is ${d.status.toLowerCase()}).`);
    }
  }

  private requireReason(reason: string): string {
    const r = clean(reason);
    if (!r || r.length < 3) throw new BadRequestException('Give a reason (at least 3 characters)');
    return r.slice(0, 300);
  }

  private snapshot(d: Dispatch): Record<string, unknown> {
    return {
      dispatchDate: d.dispatchDate,
      purpose: d.purpose,
      saleId: d.saleId,
      recipientName: d.recipientName,
      recipientPhone: d.recipientPhone,
      destinationLocation: d.destinationLocation,
      notes: d.notes,
    };
  }
}
