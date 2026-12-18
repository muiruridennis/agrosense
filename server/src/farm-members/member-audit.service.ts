// farm-members/member-audit.service.ts

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { FarmMemberEvent, MemberAuditAction } from './entities/farm-member-event.entity';

@Injectable()
export class MemberAudit {
  constructor(
    @InjectRepository(FarmMemberEvent)
    private readonly repo: Repository<FarmMemberEvent>,
  ) {}

  /** Always called with the transaction's manager, so history commits or rolls back with the change. */
  async record(
    db: EntityManager,
    e: {
      farmId: string;
      actorUserId: string | null;
      action: MemberAuditAction;
      targetUserId?: string | null;
      memberId?: string | null;
      before?: Record<string, unknown> | null;
      after?: Record<string, unknown> | null;
      reason?: string | null;
    },
  ): Promise<void> {
    await db.save(
      db.create(FarmMemberEvent, {
        farmId: e.farmId,
        actorUserId: e.actorUserId,
        targetUserId: e.targetUserId ?? null,
        memberId: e.memberId ?? null,
        action: e.action,
        before: e.before ?? null,
        after: e.after ?? null,
        reason: e.reason ?? null,
      }),
    );
  }

  async list(
    farmId: string,
    q: { action?: MemberAuditAction; targetUserId?: string; limit: number; offset: number },
  ): Promise<{ items: FarmMemberEvent[]; total: number }> {
    const [items, total] = await this.repo.findAndCount({
      where: {
        farmId,
        ...(q.action ? { action: q.action } : {}),
        ...(q.targetUserId ? { targetUserId: q.targetUserId } : {}),
      },
      order: { createdAt: 'DESC' },
      take: q.limit,
      skip: q.offset,
    });
    return { items, total };
  }
}