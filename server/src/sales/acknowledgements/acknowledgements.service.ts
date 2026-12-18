import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';

import { Farm } from '../../farms/entities/farm.entity';
import {
  Buyer,
  Sale,
  SaleAcknowledgement,
  SaleLine,
  SalesAuditLog,
} from '../entities';
import type { SaleTerms } from '../entities';
import { AckMethod, AckStatus } from '../enums/acknowledgement.enums';
import { SaleStatus } from '../enums/sale.enums';
import { BUYER_SMS_PORT } from '../ports/buyer-sms.port';
import type { BuyerSmsPort } from '../ports/buyer-sms.port';
import { SALE_SETTLEMENT_PORT } from '../ports/sale-settlement.port';
import type { SaleSettlementPort } from '../ports/sale-settlement.port';
import { allocateReceiptNumber } from '../utils/receipt-number';
import { outstandingOf } from '../utils/settlement.util';

const CODE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;

const TERM_KEYS: ReadonlyArray<keyof SaleTerms> = [
  'receiptNumber',
  'category',
  'description',
  'entryDate',
  'quantity',
  'unit',
  'unitPrice',
  'totalAmount',
  'dueDate',
  'buyerId',
  'buyerName',
  'buyerPhone',
];

export interface AckView {
  state: 'none' | 'pending' | 'expired' | 'confirmed';
  method: AckMethod | null;
  /** Masked, e.g. +254712***678. */
  sentTo: string | null;
  sentAt: Date | null;
  expiresAt: Date | null;
  confirmedAt: Date | null;
  note: string | null;
}

type ConfirmOutcome =
  | { kind: 'ok' }
  | { kind: 'none' }
  | { kind: 'expired' }
  | { kind: 'locked' }
  | { kind: 'changed' }
  | { kind: 'wrong'; remaining: number };

/** Salted with the sale id, so the same code on two sales hashes differently. */
const hashCode = (saleId: string, code: string): string =>
  createHash('sha256').update(`${saleId}:${code}`).digest('hex');

const maskPhone = (p: string | null): string | null =>
  p && p.length >= 10 ? `${p.slice(0, 7)}***${p.slice(-3)}` : p;

const money = (n: number): string =>
  n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/**
 * Evidence that the buyer agreed to a sale.
 *
 * SMS_CODE: the buyer's phone is sent the terms plus a one-time code; the
 * seller enters the code the buyer reads out. Proves the number received the
 * terms and the person holding it agreed. MANUAL: the farm attests (e.g. a
 * signed paper copy); weaker, and shown as such on the receipt.
 *
 * Once confirmed, SalesService locks the sale's terms. Only voiding remains.
 *
 * Moved from Finance. Differences: it works on Sale and its lines (the frozen
 * terms now include every line), the receipt number already exists from the
 * moment the sale was recorded, and the balance quoted in the SMS comes from
 * Finance through the settlement port.
 */
@Injectable()
export class AcknowledgementsService {
  private readonly logger = new Logger(AcknowledgementsService.name);

  constructor(
    private readonly dataSource: DataSource,
    @Inject(BUYER_SMS_PORT) private readonly sms: BuyerSmsPort,
    @Inject(SALE_SETTLEMENT_PORT) private readonly settlement: SaleSettlementPort,
  ) {}

  // ── Request a code ─────────────────────────────────────────────────────────

  async requestCode(farmId: string, userId: string, saleId: string): Promise<AckView> {
    const { ack, code, sale, buyer, number } = await this.dataSource.transaction(
      async (tx) => {
        const sale = await this.lockSale(tx, farmId, saleId);
        this.assertAckable(sale);
        if (await this.isConfirmed(farmId, saleId, tx)) {
          throw new ConflictException('The buyer has already confirmed this sale.');
        }

        const last = await tx.findOne(SaleAcknowledgement, {
          where: { saleId, method: AckMethod.SMS_CODE },
          order: { createdAt: 'DESC' },
        });
        if (last && Date.now() - new Date(last.createdAt).getTime() < RESEND_COOLDOWN_MS) {
          throw new HttpException(
            'Please wait a minute before sending another code.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        const buyer = await tx.findOneOrFail(Buyer, {
          where: { id: sale.buyerId as string, farmId },
        });
        const number = await this.receiptNumber(tx, farmId, sale);
        const lines = await this.linesOf(tx, saleId);

        await tx.update(
          SaleAcknowledgement,
          { saleId, status: AckStatus.PENDING },
          { status: AckStatus.REPLACED },
        );

        const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
        const ack = await tx.save(
          tx.create(SaleAcknowledgement, {
            farmId,
            saleId,
            buyerId: buyer.id,
            method: AckMethod.SMS_CODE,
            status: AckStatus.PENDING,
            codeHash: hashCode(saleId, code),
            phoneNumber: buyer.phoneNumber,
            attempts: 0,
            expiresAt: new Date(Date.now() + CODE_TTL_MS),
            sentAt: null,
            confirmedAt: null,
            confirmedBy: null,
            note: null,
            failureReason: null,
            terms: this.buildTerms(sale, lines, buyer, number),
            requestedBy: userId,
          }),
        );
        await this.audit(tx, farmId, userId, 'sale.ack_requested', saleId, {
          ackId: ack.id,
          sentTo: maskPhone(buyer.phoneNumber),
        });
        return { ack, code, sale, buyer, number };
      },
    );

    // What the buyer is told must be true, so the balance comes from Finance.
    // If Finance cannot answer, no text is sent (the code is withdrawn).
    let outstanding: number;
    try {
      const summary = (await this.settlement.summary(farmId, [saleId])).get(saleId);
      if (!summary) throw new Error('no summary');
      outstanding = outstandingOf(sale, summary);
    } catch (err) {
      this.logger.warn(`Cannot quote a balance for sale ${saleId}: ${String(err)}`);
      await this.dataSource.getRepository(SaleAcknowledgement).update(ack.id, {
        status: AckStatus.FAILED,
        codeHash: null,
        failureReason: 'The balance could not be checked',
      });
      throw new ServiceUnavailableException(
        'Could not check this sale’s balance with Finance, so no code was sent. Try again shortly.',
      );
    }

    // The SMS goes out after the transaction commits: a slow or failing SMS
    // provider must never hold database locks or roll the request back.
    const farmName = await this.farmName(farmId);
    const lines = await this.linesOf(this.dataSource.manager, saleId);
    const what =
      lines.length === 1
        ? `${lines[0].quantity}${lines[0].unit ? ' ' + lines[0].unit : ''} ${lines[0].description.slice(0, 60)}`
        : `${lines[0].description.slice(0, 40)} +${lines.length - 1} more`;
    const text =
      `${farmName}: ${what}. Total KES ${money(sale.totalAmount)}` +
      (outstanding > 0
        ? `, balance KES ${money(outstanding)}${sale.dueDate ? ' due ' + sale.dueDate : ''}`
        : ', paid in full') +
      `. Ref ${number}. Code ${code}. Give this code to the seller only if you agree to these terms.`;

    const repo = this.dataSource.getRepository(SaleAcknowledgement);
    try {
      await this.sms.send(buyer.phoneNumber, text);
    } catch (err) {
      // Log the failure, never the message (it contains the code).
      this.logger.error(
        `Could not SMS buyer for sale ${saleId}: ${err instanceof Error ? err.message : String(err)}`,
      );
      await repo.update(ack.id, {
        status: AckStatus.FAILED,
        codeHash: null,
        failureReason: 'The SMS could not be sent',
      });
      throw err instanceof HttpException
        ? err
        : new BadGatewayException('Could not send the SMS. Please try again.');
    }
    await repo.update(ack.id, { sentAt: new Date() });
    return this.getStatus(farmId, saleId);
  }

  // ── Enter the code ─────────────────────────────────────────────────────────

  async confirmWithCode(
    farmId: string,
    userId: string,
    saleId: string,
    code: string,
  ): Promise<AckView> {
    // Decide inside the transaction, throw after it commits: a wrong-code
    // attempt must be counted even though the caller gets an error.
    const outcome = await this.dataSource.transaction(
      async (tx): Promise<ConfirmOutcome> => {
        const sale = await this.lockSale(tx, farmId, saleId);
        if (sale.status === SaleStatus.VOIDED) {
          throw new ConflictException('This sale has been voided.');
        }
        if (await this.isConfirmed(farmId, saleId, tx)) {
          throw new ConflictException('The buyer has already confirmed this sale.');
        }

        const ack = await tx.findOne(SaleAcknowledgement, {
          where: { saleId, status: AckStatus.PENDING, method: AckMethod.SMS_CODE },
          lock: { mode: 'pessimistic_write' },
        });
        if (!ack) return { kind: 'none' };

        const fail = async (reason: string): Promise<void> => {
          ack.status = AckStatus.FAILED;
          ack.failureReason = reason;
          ack.codeHash = null;
          await tx.save(ack);
        };

        if (ack.expiresAt && new Date(ack.expiresAt).getTime() < Date.now()) {
          await fail('The code expired');
          return { kind: 'expired' };
        }

        const buyer = await tx.findOneOrFail(Buyer, {
          where: { id: ack.buyerId, farmId },
        });
        const lines = await this.linesOf(tx, saleId);
        const current = this.buildTerms(sale, lines, buyer, sale.receiptNumber ?? '');
        if (!this.sameTerms(current, ack.terms)) {
          await fail('The sale changed after the code was sent');
          return { kind: 'changed' };
        }

        const expected = ack.codeHash ? Buffer.from(ack.codeHash, 'hex') : null;
        const given = Buffer.from(hashCode(saleId, code), 'hex');
        const match =
          !!expected && expected.length === given.length && timingSafeEqual(expected, given);

        if (!match) {
          ack.attempts += 1;
          if (ack.attempts >= MAX_ATTEMPTS) {
            await fail('Too many wrong codes');
            return { kind: 'locked' };
          }
          await tx.save(ack);
          return { kind: 'wrong', remaining: MAX_ATTEMPTS - ack.attempts };
        }

        ack.status = AckStatus.CONFIRMED;
        ack.confirmedAt = new Date();
        ack.confirmedBy = userId;
        ack.codeHash = null;
        await tx.save(ack);
        await this.audit(tx, farmId, userId, 'sale.ack_confirmed', saleId, {
          ackId: ack.id,
          method: AckMethod.SMS_CODE,
        });
        return { kind: 'ok' };
      },
    );

    switch (outcome.kind) {
      case 'ok':
        return this.getStatus(farmId, saleId);
      case 'none':
        throw new BadRequestException('No code is waiting for this sale. Send a new code first.');
      case 'expired':
        throw new BadRequestException('That code has expired. Send a new one.');
      case 'locked':
        throw new BadRequestException('Too many wrong codes. Send a new code to try again.');
      case 'changed':
        throw new ConflictException(
          'This sale was changed after the code was sent. Send a new code so the buyer agrees to the current terms.',
        );
      case 'wrong':
        throw new BadRequestException(
          `That code is not right. ${outcome.remaining} attempt${outcome.remaining === 1 ? '' : 's'} left.`,
        );
    }
  }

  // ── Farm attests (weaker) ──────────────────────────────────────────────────

  async confirmManually(
    farmId: string,
    userId: string,
    saleId: string,
    note?: string,
  ): Promise<AckView> {
    await this.dataSource.transaction(async (tx) => {
      const sale = await this.lockSale(tx, farmId, saleId);
      this.assertAckable(sale);
      if (await this.isConfirmed(farmId, saleId, tx)) {
        throw new ConflictException('This sale is already confirmed.');
      }
      const buyer = await tx.findOneOrFail(Buyer, {
        where: { id: sale.buyerId as string, farmId },
      });
      const number = await this.receiptNumber(tx, farmId, sale);
      const lines = await this.linesOf(tx, saleId);

      await tx.update(
        SaleAcknowledgement,
        { saleId, status: AckStatus.PENDING },
        { status: AckStatus.REPLACED },
      );
      const ack = await tx.save(
        tx.create(SaleAcknowledgement, {
          farmId,
          saleId,
          buyerId: buyer.id,
          method: AckMethod.MANUAL,
          status: AckStatus.CONFIRMED,
          codeHash: null,
          phoneNumber: null,
          attempts: 0,
          expiresAt: null,
          sentAt: null,
          confirmedAt: new Date(),
          confirmedBy: userId,
          note: typeof note === 'string' && note.trim() ? note.trim() : null,
          failureReason: null,
          terms: this.buildTerms(sale, lines, buyer, number),
          requestedBy: userId,
        }),
      );
      await this.audit(tx, farmId, userId, 'sale.ack_manual', saleId, {
        ackId: ack.id,
        note: ack.note,
      });
    });
    return this.getStatus(farmId, saleId);
  }

  // ── Reads ──────────────────────────────────────────────────────────────────

  async getStatus(
    farmId: string,
    saleId: string,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<AckView> {
    const exists = (await manager.count(Sale, { where: { id: saleId, farmId } })) > 0;
    if (!exists) throw new NotFoundException('Sale not found');

    const confirmed = await this.latestConfirmed(farmId, saleId, manager);
    if (confirmed) return this.view('confirmed', confirmed);

    const pending = await manager.findOne(SaleAcknowledgement, {
      where: { farmId, saleId, status: AckStatus.PENDING },
    });
    if (pending) {
      const expired =
        !!pending.expiresAt && new Date(pending.expiresAt).getTime() < Date.now();
      return this.view(expired ? 'expired' : 'pending', pending);
    }
    return {
      state: 'none',
      method: null,
      sentTo: null,
      sentAt: null,
      expiresAt: null,
      confirmedAt: null,
      note: null,
    };
  }

  async isConfirmed(
    farmId: string,
    saleId: string,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<boolean> {
    return (
      (await manager.count(SaleAcknowledgement, {
        where: { farmId, saleId, status: AckStatus.CONFIRMED },
      })) > 0
    );
  }

  latestConfirmed(
    farmId: string,
    saleId: string,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<SaleAcknowledgement | null> {
    return manager.findOne(SaleAcknowledgement, {
      where: { farmId, saleId, status: AckStatus.CONFIRMED },
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private view(state: AckView['state'], a: SaleAcknowledgement): AckView {
    return {
      state,
      method: a.method,
      sentTo: maskPhone(a.phoneNumber),
      sentAt: a.sentAt,
      expiresAt: a.expiresAt,
      confirmedAt: a.confirmedAt,
      note: a.note,
    };
  }

  private async lockSale(tx: EntityManager, farmId: string, saleId: string): Promise<Sale> {
    const sale = await tx.findOne(Sale, {
      where: { id: saleId, farmId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  private linesOf(m: EntityManager, saleId: string): Promise<SaleLine[]> {
    return m.find(SaleLine, { where: { saleId }, order: { position: 'ASC' } });
  }

  /** Sales get their number when recorded; this only covers rows that somehow lack one. */
  private async receiptNumber(tx: EntityManager, farmId: string, sale: Sale): Promise<string> {
    if (sale.receiptNumber) return sale.receiptNumber;
    sale.receiptNumber = await allocateReceiptNumber(tx, farmId);
    await tx.save(sale);
    return sale.receiptNumber;
  }

  private assertAckable(sale: Sale): void {
    if (sale.status === SaleStatus.VOIDED) {
      throw new ConflictException('This sale has been voided.');
    }
    if (!sale.buyerId) {
      throw new BadRequestException(
        'Attach a buyer to this sale before asking the buyer to confirm it.',
      );
    }
  }

  /**
   * The frozen terms. For a single line the old single-item fields are filled
   * as before; for several lines they stay null and `lines` carries the detail.
   */
  private buildTerms(sale: Sale, lines: SaleLine[], buyer: Buyer, receiptNumber: string): SaleTerms {
    const single = lines.length === 1 ? lines[0] : null;
    return {
      receiptNumber,
      category: sale.category,
      description:
        lines.length === 1
          ? lines[0].description
          : `${lines[0]?.description ?? ''} +${Math.max(0, lines.length - 1)} more`,
      entryDate: sale.saleDate,
      quantity: single?.quantity ?? null,
      unit: single?.unit ?? null,
      unitPrice: single?.unitPrice ?? null,
      totalAmount: sale.totalAmount,
      dueDate: sale.dueDate,
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerPhone: buyer.phoneNumber,
      lines: lines.map((l) => ({
        description: l.description,
        quantity: l.quantity,
        unit: l.unit,
        unitPrice: l.unitPrice,
        lineTotal: l.lineTotal,
      })),
    };
  }

  /** Key-by-key: Postgres jsonb does not preserve key order, so lines are compared as ordered tuples. */
  private sameTerms(a: SaleTerms, b: SaleTerms): boolean {
    const tuples = (t: SaleTerms) =>
      JSON.stringify(
        (t.lines ?? []).map((l) => [l.description, l.quantity, l.unit, l.unitPrice, l.lineTotal]),
      );
    return TERM_KEYS.every((k) => a[k] === b[k]) && tuples(a) === tuples(b);
  }

  private async farmName(farmId: string): Promise<string> {
    const farm = await this.dataSource.getRepository(Farm).findOne({ where: { id: farmId } });
    return (farm as { name?: string } | null)?.name ?? 'Your seller';
  }

  private async audit(
    tx: EntityManager,
    farmId: string,
    actorId: string,
    action: string,
    entityId: string,
    after: Record<string, unknown>,
  ): Promise<void> {
    await tx.save(
      tx.create(SalesAuditLog, {
        farmId,
        actorId,
        action,
        entityType: 'sale',
        entityId,
        before: null,
        after,
        reason: null,
      }),
    );
  }
}
