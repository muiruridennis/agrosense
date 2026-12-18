import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { CreateBuyerDto, UpdateBuyerDto } from '../dtos/buyer.dto';
import { Buyer, SalesAuditLog } from '../entities';
import { isUniqueViolation, parseBoolParam, parseIntParam } from '../utils/sales.utils';
import { normalizePhone } from '../../common/utils/phone.util';

export interface BuyerFilters {
  search?: string;
  includeArchived: boolean;
  limit: number;
  offset: number;
}

export function parseBuyerFilters(
  q: Record<string, string | undefined>,
): BuyerFilters {
  return {
    search: q.search?.trim() || undefined,
    includeArchived: parseBoolParam(q.includeArchived),
    limit: parseIntParam(q.limit, 'limit', 50, 1, 200),
    offset: parseIntParam(q.offset, 'offset', 0, 0, 1_000_000),
  };
}

const clean = (v?: string | null): string | null => v?.trim() || null;

/**
 * Buyers are never deleted (sales and receipts point at them); they are
 * archived. Every change to a buyer's identity details is audit-logged,
 * because who a sale was made to is part of the evidence.
 */
@Injectable()
export class BuyersService {
  constructor(
    @InjectRepository(Buyer) private readonly repo: Repository<Buyer>,
    private readonly dataSource: DataSource,
  ) {}

  async create(farmId: string, userId: string, dto: CreateBuyerDto): Promise<Buyer> {
    const phoneNumber = normalizePhone(dto.phoneNumber);
    try {
      return await this.dataSource.transaction(async (tx) => {
        const buyer = await tx.save(
          tx.create(Buyer, {
            farmId,
            name: dto.name.trim(),
            phoneNumber,
            alternatePhone: dto.alternatePhone ? normalizePhone(dto.alternatePhone) : null,
            idNumber: clean(dto.idNumber),
            location: clean(dto.location),
            notes: clean(dto.notes),
            createdBy: userId,
            archivedAt: null,
          }),
        );
        await this.audit(tx, farmId, userId, 'buyer.create', buyer.id, null, this.snapshot(buyer));
        return buyer;
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        const existing = await this.repo.findOne({ where: { farmId, phoneNumber } });
        throw new ConflictException({
          message: `A buyer with this phone number already exists${existing ? ` (${existing.name})` : ''}`,
          existingBuyerId: existing?.id ?? null,
        });
      }
      throw err;
    }
  }

  async get(farmId: string, id: string): Promise<Buyer> {
    const buyer = await this.repo.findOne({ where: { id, farmId } });
    if (!buyer) throw new NotFoundException('Buyer not found');
    return buyer;
  }

  /** For attaching to a new sale: must exist in this farm and not be archived. */
  async getActive(farmId: string, id: string): Promise<Buyer> {
    const buyer = await this.get(farmId, id);
    if (buyer.archivedAt) {
      throw new BadRequestException('This buyer is archived. Unarchive them to record a new sale.');
    }
    return buyer;
  }

  async list(farmId: string, f: BuyerFilters): Promise<{ items: Buyer[]; total: number }> {
    const qb = this.repo.createQueryBuilder('b').where('b.farmId = :farmId', { farmId });
    if (!f.includeArchived) qb.andWhere('b.archivedAt IS NULL');
    if (f.search) {
      const escaped = f.search.replace(/[\\%_]/g, (c) => `\\${c}`);
      const digits = f.search.replace(/\D/g, '');
      if (digits.length >= 3) {
        qb.andWhere('(b.name ILIKE :q OR b.phoneNumber LIKE :p)', {
          q: `%${escaped}%`,
          p: `%${digits}%`,
        });
      } else {
        qb.andWhere('b.name ILIKE :q', { q: `%${escaped}%` });
      }
    }
    const [items, total] = await qb
      .orderBy('b.name', 'ASC')
      .take(f.limit)
      .skip(f.offset)
      .getManyAndCount();
    return { items, total };
  }

  async update(farmId: string, userId: string, id: string, dto: UpdateBuyerDto): Promise<Buyer> {
    try {
      return await this.dataSource.transaction(async (tx) => {
        const buyer = await tx.findOne(Buyer, {
          where: { id, farmId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!buyer) throw new NotFoundException('Buyer not found');
        const before = this.snapshot(buyer);

        if (dto.name !== undefined) buyer.name = dto.name.trim();
        if (dto.phoneNumber !== undefined) buyer.phoneNumber = normalizePhone(dto.phoneNumber);
        if (dto.alternatePhone !== undefined)
          buyer.alternatePhone = dto.alternatePhone ? normalizePhone(dto.alternatePhone) : null;
        if (dto.idNumber !== undefined) buyer.idNumber = clean(dto.idNumber);
        if (dto.location !== undefined) buyer.location = clean(dto.location);
        if (dto.notes !== undefined) buyer.notes = clean(dto.notes);

        await tx.save(buyer);
        await this.audit(tx, farmId, userId, 'buyer.update', id, before, this.snapshot(buyer));
        return buyer;
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException('Another buyer on this farm already has that phone number');
      }
      throw err;
    }
  }

  async setArchived(
    farmId: string,
    userId: string,
    id: string,
    archived: boolean,
  ): Promise<Buyer> {
    return this.dataSource.transaction(async (tx) => {
      const buyer = await tx.findOne(Buyer, {
        where: { id, farmId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!buyer) throw new NotFoundException('Buyer not found');
      const before = this.snapshot(buyer);
      buyer.archivedAt = archived ? new Date() : null;
      await tx.save(buyer);
      await this.audit(
        tx,
        farmId,
        userId,
        archived ? 'buyer.archive' : 'buyer.unarchive',
        id,
        before,
        this.snapshot(buyer),
      );
      return buyer;
    });
  }

  private snapshot(b: Buyer): Record<string, unknown> {
    return {
      name: b.name,
      phoneNumber: b.phoneNumber,
      alternatePhone: b.alternatePhone,
      idNumber: b.idNumber,
      location: b.location,
      archived: !!b.archivedAt,
    };
  }

  private async audit(
    tx: import('typeorm').EntityManager,
    farmId: string,
    actorId: string,
    action: string,
    entityId: string,
    before: Record<string, unknown> | null,
    after: Record<string, unknown> | null,
  ): Promise<void> {
    await tx.save(
      tx.create(SalesAuditLog, {
        farmId,
        actorId,
        action,
        entityType: 'buyer',
        entityId,
        before,
        after,
        reason: null,
      }),
    );
  }
}