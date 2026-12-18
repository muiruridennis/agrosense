// farm-members/farm-ownership.service.ts

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  In,
  IsNull,
  LessThan,
  Repository,
} from 'typeorm';

import { FarmMember, FarmMemberRole } from './entities/farm-member.entity';
import { MemberAuditAction } from './entities/farm-member-event.entity';
import {
  FarmOwnershipTransfer,
  OwnershipTransferStatus,
} from './entities/farm-ownership-transfer.entity';
import { OfferOwnershipTransferDto } from './dtos/member-actions.dto';
import {
  FarmMemberEvents,
  OwnershipTransferredPayload,
} from './events/farm-member.events';
import { MemberAudit } from './member-audit.service';
import {
  toMemberResponse,
  type FarmMemberResponse,
} from './member-response.mapper';
import { maskPhone, normalizeMobilePhone } from './phone.util';
import {
  MEMBER_NOTIFIER,
  OWNER_REAUTH,
  type MemberNotifier,
  type OwnerReauth,
} from './ports/member-ports';

import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { FarmsService } from '../farms/farms.service';

/** How long an ownership offer stays open. */
export const OWNERSHIP_OFFER_TTL_MS = 72 * 60 * 60 * 1000;

export interface OwnershipOfferView {
  id: string;
  farmId: string;
  status: OwnershipTransferStatus;
  expiresAt: Date;
  toUserId: string;
  /** Masked: the owner already typed the number, and others should not see it in full. */
  toPhone: string;
  toName: string | null;
}

export interface IncomingOwnershipOffer {
  id: string;
  farmId: string;
  fromName: string | null;
  expiresAt: Date;
}

type AcceptOutcome =
  | { kind: 'ok'; farmId: string; fromUserId: string; toUserId: string }
  | { kind: 'expired' }
  | { kind: 'stale' };

/**
 * Ownership moves in two steps. The owner OFFERS to a person who already has an
 * active account; nothing changes until that person ACCEPTS. This replaces the
 * old instant transfer, where one typo in a phone number gave the farm away.
 *
 * Lock order is always: owner membership, then the offer row. Every method
 * follows it, so concurrent requests cannot deadlock, and a double-click on
 * "accept" lets exactly one through.
 */
@Injectable()
export class FarmOwnershipService {
  private readonly logger = new Logger(FarmOwnershipService.name);

  constructor(
    @InjectRepository(FarmOwnershipTransfer)
    private readonly transfers: Repository<FarmOwnershipTransfer>,
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly farmsService: FarmsService,
    private readonly audit: MemberAudit,
    private readonly eventEmitter: EventEmitter2,
    @Optional()
    @Inject(MEMBER_NOTIFIER)
    private readonly notifier?: MemberNotifier,
    @Optional() @Inject(OWNER_REAUTH) private readonly reauth?: OwnerReauth,
  ) {}

  // ===========================================================================
  // OWNER SIDE
  // ===========================================================================

  async offer(
    farmId: string,
    ownerUserId: string,
    dto: OfferOwnershipTransferDto,
  ): Promise<OwnershipOfferView> {
    // Authorize first: a non-owner must learn nothing about which numbers are registered.
    const isOwner = await this.dataSource.getRepository(FarmMember).exist({
      where: {
        farmId,
        userId: ownerUserId,
        role: FarmMemberRole.OWNER,
        removedAt: IsNull(),
      },
    });
    if (!isOwner)
      throw new ForbiddenException('Only the farm owner can do this.');

    const phone = normalizeMobilePhone(dto.phone);

    if (this.reauth) {
      const ok =
        !!dto.password &&
        (await this.reauth.verifyPassword(ownerUserId, dto.password));
      if (!ok)
        throw new ForbiddenException(
          'Confirm your password to transfer ownership.',
        );
    }

    const recipient = await this.usersService.findByPhoneNumber(phone);
    if (!recipient || !recipient.password) {
      throw new BadRequestException(
        'That number does not belong to an active AgroSense account. Ask them to sign up and set a password first.',
      );
    }
    if (recipient.id === ownerUserId)
      throw new BadRequestException('You already own this farm.');

    const offer = await this.dataSource.transaction(async (tx) => {
      await this.lockCurrentOwner(tx, farmId, ownerUserId);
      await this.expireStale(tx, farmId);

      const open = await tx.findOne(FarmOwnershipTransfer, {
        where: { farmId, status: OwnershipTransferStatus.PENDING },
      });
      if (open) {
        throw new ConflictException(
          'There is already an open ownership offer. Cancel it before making a new one.',
        );
      }

      const created = await tx.save(
        tx.create(FarmOwnershipTransfer, {
          farmId,
          fromUserId: ownerUserId,
          toUserId: recipient.id,
          status: OwnershipTransferStatus.PENDING,
          expiresAt: new Date(Date.now() + OWNERSHIP_OFFER_TTL_MS),
          respondedAt: null,
        }),
      );
      await this.audit.record(tx, {
        farmId,
        actorUserId: ownerUserId,
        targetUserId: recipient.id,
        action: MemberAuditAction.OWNERSHIP_OFFERED,
        after: { expiresAt: created.expiresAt.toISOString() },
      });
      return created;
    });

    if (this.notifier) {
      try {
        await this.notifier.sendOwnershipOffer({
          phone,
          farmId,
          expiresAt: offer.expiresAt,
        });
      } catch (err) {
        this.logger.error(
          `Ownership offer SMS failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    return {
      id: offer.id,
      farmId,
      status: offer.status,
      expiresAt: offer.expiresAt,
      toUserId: recipient.id,
      toPhone: maskPhone(phone),
      toName: recipient.fullName ?? null,
    };
  }

  async cancel(
    farmId: string,
    ownerUserId: string,
    transferId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (tx) => {
      await this.lockCurrentOwner(tx, farmId, ownerUserId);
      const offer = await this.lockOffer(tx, transferId);
      if (!offer || offer.farmId !== farmId)
        throw new NotFoundException('Ownership offer not found');
      if (offer.status !== OwnershipTransferStatus.PENDING) {
        throw new ConflictException('This offer is no longer open.');
      }
      offer.status = OwnershipTransferStatus.CANCELLED;
      offer.respondedAt = new Date();
      await tx.save(offer);
      await this.audit.record(tx, {
        farmId,
        actorUserId: ownerUserId,
        targetUserId: offer.toUserId,
        action: MemberAuditAction.OWNERSHIP_CANCELLED,
      });
    });
  }

  /** The farm's open offer, if any. Owner only (checked here as well as at the route). */
  async pendingForFarm(
    farmId: string,
    ownerUserId: string,
  ): Promise<OwnershipOfferView | null> {
    const isOwner = await this.dataSource.getRepository(FarmMember).exist({
      where: {
        farmId,
        userId: ownerUserId,
        role: FarmMemberRole.OWNER,
        removedAt: IsNull(),
      },
    });
    if (!isOwner)
      throw new ForbiddenException('Only the farm owner can do this.');
    await this.expireStale(this.dataSource.manager, farmId);
    const offer = await this.transfers.findOne({
      where: { farmId, status: OwnershipTransferStatus.PENDING },
    });
    if (!offer) return null;
    const to = await this.dataSource
      .getRepository(User)
      .findOne({ where: { id: offer.toUserId } });
    return {
      id: offer.id,
      farmId,
      status: offer.status,
      expiresAt: offer.expiresAt,
      toUserId: offer.toUserId,
      toPhone: to && to.phoneNumber ? maskPhone(to.phoneNumber) : '••••',
      toName: to?.fullName ?? null,
    };
  }

  // ===========================================================================
  // RECIPIENT SIDE (user-scoped: the recipient is not a member of the farm yet)
  // ===========================================================================

  async incoming(userId: string): Promise<IncomingOwnershipOffer[]> {
    const open = await this.transfers.find({
      where: { toUserId: userId, status: OwnershipTransferStatus.PENDING },
      order: { createdAt: 'DESC' },
    });
    const live = open.filter((o) => o.expiresAt.getTime() > Date.now());
    if (live.length === 0) return [];
    const owners = await this.dataSource
      .getRepository(User)
      .find({
        where: { id: In(live.map((o) => o.fromUserId)) },
        select: ['id', 'fullName'],
      });
    const names = new Map(owners.map((u) => [u.id, u.fullName ?? null]));
    return live.map((o) => ({
      id: o.id,
      farmId: o.farmId,
      fromName: names.get(o.fromUserId) ?? null,
      expiresAt: o.expiresAt,
    }));
  }

  async decline(userId: string, transferId: string): Promise<void> {
    await this.dataSource.transaction(async (tx) => {
      const probe = await tx.findOne(FarmOwnershipTransfer, {
        where: { id: transferId },
      });
      if (!probe || probe.toUserId !== userId)
        throw new NotFoundException('Ownership offer not found');

      // Same lock order as every other path: owner membership first.
      await this.lockActiveOwnerRow(tx, probe.farmId);
      const offer = await this.lockOffer(tx, transferId);
      if (!offer || offer.toUserId !== userId)
        throw new NotFoundException('Ownership offer not found');
      if (offer.status !== OwnershipTransferStatus.PENDING) {
        throw new ConflictException('This offer is no longer open.');
      }
      offer.status = OwnershipTransferStatus.DECLINED;
      offer.respondedAt = new Date();
      await tx.save(offer);
      await this.audit.record(tx, {
        farmId: offer.farmId,
        actorUserId: userId,
        targetUserId: userId,
        action: MemberAuditAction.OWNERSHIP_DECLINED,
      });
    });
  }

  /**
   * Accepting makes the recipient the owner and the previous owner a manager,
   * in one transaction. The previous owner is demoted first because the
   * database allows only one active owner per farm.
   */
  async accept(
    userId: string,
    transferId: string,
  ): Promise<{ newOwner: FarmMemberResponse; oldOwner: FarmMemberResponse }> {
    const outcome = await this.dataSource.transaction(
      async (tx): Promise<AcceptOutcome> => {
        const probe = await tx.findOne(FarmOwnershipTransfer, {
          where: { id: transferId },
        });
        if (!probe || probe.toUserId !== userId)
          throw new NotFoundException('Ownership offer not found');
        const farmId = probe.farmId;

        const currentOwner = await this.lockActiveOwnerRow(tx, farmId);
        const offer = await this.lockOffer(tx, transferId);
        if (!offer || offer.toUserId !== userId)
          throw new NotFoundException('Ownership offer not found');
        if (offer.status !== OwnershipTransferStatus.PENDING) {
          throw new ConflictException('This offer is no longer open.');
        }

        if (offer.expiresAt.getTime() <= Date.now()) {
          offer.status = OwnershipTransferStatus.EXPIRED;
          offer.respondedAt = new Date();
          await tx.save(offer);
          return { kind: 'expired' };
        }
        if (!currentOwner || currentOwner.userId !== offer.fromUserId) {
          // The farm changed hands since the offer was made.
          offer.status = OwnershipTransferStatus.CANCELLED;
          offer.respondedAt = new Date();
          await tx.save(offer);
          return { kind: 'stale' };
        }

        const recipient = await tx
          .getRepository(User)
          .findOne({ where: { id: userId } });
        if (!recipient?.password) {
          throw new ForbiddenException(
            'Finish setting up your account (set a password) before accepting.',
          );
        }

        // 1) Demote the previous owner.
        currentOwner.role = FarmMemberRole.MANAGER;
        currentOwner.updatedBy = userId;
        await tx.save(currentOwner);

        // 2) Promote (or create) the new owner.
        const repo = tx.getRepository(FarmMember);
        let next = await repo.findOne({ where: { farmId, userId } });
        if (next) {
          next.role = FarmMemberRole.OWNER;
          next.removedAt = null;
          next.removedBy = null;
          next.updatedBy = userId;
        } else {
          next = repo.create({
            farmId,
            userId,
            role: FarmMemberRole.OWNER,
            removedAt: null,
            joinedAt: new Date(),
            createdBy: userId,
            updatedBy: userId,
          });
        }
        await repo.save(next);

        // 3) Keep Farm.ownerId in step with the membership.
        await this.farmsService.setOwner(farmId, userId, tx);

        offer.status = OwnershipTransferStatus.ACCEPTED;
        offer.respondedAt = new Date();
        await tx.save(offer);

        await this.audit.record(tx, {
          farmId,
          actorUserId: userId,
          targetUserId: userId,
          memberId: next.id,
          action: MemberAuditAction.OWNERSHIP_ACCEPTED,
          before: { ownerUserId: offer.fromUserId },
          after: { ownerUserId: userId },
        });
        await this.audit.record(tx, {
          farmId,
          actorUserId: userId,
          targetUserId: offer.fromUserId,
          memberId: currentOwner.id,
          action: MemberAuditAction.ROLE_CHANGED,
          before: { role: FarmMemberRole.OWNER },
          after: { role: FarmMemberRole.MANAGER },
          reason: 'Ownership transferred',
        });
        return {
          kind: 'ok',
          farmId,
          fromUserId: offer.fromUserId,
          toUserId: userId,
        };
      },
    );

    if (outcome.kind === 'expired')
      throw new GoneException('This ownership offer has expired.');
    if (outcome.kind === 'stale') {
      throw new ConflictException(
        'This offer is no longer valid because the farm owner changed.',
      );
    }

    const payload: OwnershipTransferredPayload = {
      farmId: outcome.farmId,
      fromUserId: outcome.fromUserId,
      toUserId: outcome.toUserId,
    };
    try {
      await this.eventEmitter.emitAsync(
        FarmMemberEvents.OWNERSHIP_TRANSFERRED,
        payload,
      );
    } catch (err) {
      this.logger.error(
        `Listener failed for ownership transfer: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const members = await this.dataSource.getRepository(FarmMember).find({
      where: {
        farmId: outcome.farmId,
        userId: In([outcome.fromUserId, outcome.toUserId]),
        removedAt: IsNull(),
      },
      relations: ['user'],
    });
    const viewer = { userId, role: FarmMemberRole.OWNER };
    const newOwner = members.find(
      (m) => m.userId === outcome.toUserId,
    ) as FarmMember;
    const oldOwner = members.find(
      (m) => m.userId === outcome.fromUserId,
    ) as FarmMember;
    return {
      newOwner: toMemberResponse(newOwner, viewer),
      oldOwner: toMemberResponse(oldOwner, viewer),
    };
  }

  // ===========================================================================
  // INTERNALS
  // ===========================================================================

  /** Locks the active owner row of the farm, whoever it is. */
  private async lockActiveOwnerRow(
    tx: EntityManager,
    farmId: string,
  ): Promise<FarmMember | null> {
    return tx
      .getRepository(FarmMember)
      .createQueryBuilder('m')
      .setLock('pessimistic_write')
      .where(
        `m.farmId = :farmId AND m.role = 'owner' AND m.removedAt IS NULL`,
        { farmId },
      )
      .getOne();
  }

  /** Locks the owner row and requires it to belong to `userId`. */
  private async lockCurrentOwner(
    tx: EntityManager,
    farmId: string,
    userId: string,
  ): Promise<FarmMember> {
    const owner = await this.lockActiveOwnerRow(tx, farmId);
    if (!owner || owner.userId !== userId) {
      throw new ForbiddenException('Only the farm owner can do this.');
    }
    return owner;
  }

  private lockOffer(
    tx: EntityManager,
    id: string,
  ): Promise<FarmOwnershipTransfer | null> {
    return tx
      .getRepository(FarmOwnershipTransfer)
      .createQueryBuilder('t')
      .setLock('pessimistic_write')
      .where('t.id = :id', { id })
      .getOne();
  }

  /** Offers past their expiry stop being "open" so a new one can be made. */
  private async expireStale(db: EntityManager, farmId: string): Promise<void> {
    await db.update(
      FarmOwnershipTransfer,
      {
        farmId,
        status: OwnershipTransferStatus.PENDING,
        expiresAt: LessThan(new Date()),
      },
      { status: OwnershipTransferStatus.EXPIRED, respondedAt: new Date() },
    );
  }
}
