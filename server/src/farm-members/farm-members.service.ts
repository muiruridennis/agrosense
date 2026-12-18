// farm-members/farm-members.service.ts

import {
  ConflictException,
  ForbiddenException,
  forwardRef,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, IsNull, Not, Repository } from 'typeorm';

import { FarmMember, FarmMemberRole } from './entities/farm-member.entity';
import { MemberAuditAction } from './entities/farm-member-event.entity';
import { CreateFarmMemberDto } from './dtos/create-farm-member.dto';
import { UpdateFarmMemberDto } from './dtos/update-farm-member.dto';
import {
  FarmMemberEvents,
  FarmMemberAddedPayload,
  FarmMemberRemovedPayload,
  FarmMemberRoleChangedPayload,
} from './events/farm-member.events';
import { MemberAudit } from './member-audit.service';
import {
  assertCanAddRole,
  assertCanAssignRole,
  assertCanManageMember,
  assertCanManageMembers,
} from './member-policy';
import {
  toMemberResponse,
  type FarmMemberResponse,
} from './member-response.mapper';
import { MEMBER_NOTIFIER, type MemberNotifier } from './ports/member-ports';
import { isUniqueViolation, normalizeMobilePhone } from './phone.util';

import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { Farm } from '../farms/entities/farm.entity';
import {
  generateLoginCode,
  formatLoginCode,
} from '../auth/utils/login-code.util';

/** How long a first-time login code stays valid. */
export const LOGIN_CODE_TTL_MS = 24 * 60 * 60 * 1000;
/** Minimum gap between two codes for the same account (stops SMS spam and code churn). */
export const LOGIN_CODE_COOLDOWN_MS = 60 * 1000;

/**
 * sms           sent to the member's phone (never shown to the inviter)
 * sms_failed    code issued but the SMS could not be sent
 * handover      shown once to the inviter to give in person
 * not_required  the person already has an account/password
 * blocked       hand-over refused: the account is also pending on another farm
 * recently_sent a code was issued less than a minute ago
 */
export type CodeDelivery =
  | 'sms'
  | 'sms_failed'
  | 'handover'
  | 'not_required'
  | 'blocked'
  | 'recently_sent';

const DELIVERY_MESSAGES: Record<CodeDelivery, string> = {
  sms: 'A login code was sent to the member by SMS.',
  sms_failed:
    'The member was added, but the SMS could not be sent. Try again in a minute, or use hand-over.',
  handover:
    'Give this one-time code to the member in person. It will not be shown again.',
  not_required:
    'This person already has an AgroSense account and can sign in as usual.',
  blocked:
    'This phone number has a pending invitation from another farm, so a code cannot be handed over. A new code can still be sent by SMS.',
  recently_sent:
    'A login code was sent a moment ago. Ask the member to check their SMS, or try again in a minute.',
};

export interface CreateMemberResult {
  member: FarmMemberResponse;
  /** Present ONLY when delivery is 'handover'. */
  loginCode: { code: string; expiresAt: Date } | null;
  delivery: CodeDelivery;
  message: string;
}

export interface RegenerateCodeResult {
  delivery: CodeDelivery;
  /** Present ONLY when delivery is 'handover'. */
  loginCode: { code: string; expiresAt: Date } | null;
  expiresAt: Date | null;
  message: string;
}

export interface MemberListOptions {
  role?: FarmMemberRole;
  limit?: number;
  offset?: number;
}

interface IssuedCode {
  plaintext: string;
  expiresAt: Date;
}

interface CreatePlan {
  memberId: string;
  userId: string;
  phone: string;
  role: FarmMemberRole;
  reactivated: boolean;
  delivery: CodeDelivery;
  code: IssuedCode | null;
}

const ROLE_RANK: Record<FarmMemberRole, number> = {
  [FarmMemberRole.OWNER]: 0,
  [FarmMemberRole.MANAGER]: 1,
  [FarmMemberRole.WORKER]: 2,
};

@Injectable()
export class FarmMembersService {
  private readonly logger = new Logger(FarmMembersService.name);

  constructor(
    @InjectRepository(FarmMember)
    private readonly memberRepo: Repository<FarmMember>,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    private readonly dataSource: DataSource,
    private readonly audit: MemberAudit,
    private readonly eventEmitter: EventEmitter2,
    @Optional()
    @Inject(MEMBER_NOTIFIER)
    private readonly notifier?: MemberNotifier,
  ) {}

  // ===========================================================================
  // CREATE MEMBER
  // ===========================================================================

  /**
   * Adds or reactivates a membership.
   *
   * Rules (see member-policy.ts): owners add managers and workers, managers add
   * workers, nobody adds an owner (ownership is transferred in two steps).
   *
   * Login codes: a person who already has a password gets none. Otherwise a
   * one-time code is SMSed to their phone and never shown to the inviter.
   * `delivery: 'handover'` shows it once instead, but only for accounts that
   * exist only on this farm, so one farm can never obtain a working code for an
   * account another farm invited.
   */
  async createMember(
    farmId: string,
    requestingUserId: string,
    dto: CreateFarmMemberDto,
  ): Promise<CreateMemberResult> {
    const actor = await this.verifyAccess(requestingUserId, farmId);
    assertCanAddRole(actor.role, dto.role);

    const phone = normalizeMobilePhone(dto.phone);
    const requested = dto.delivery ?? 'sms';
    if (requested === 'sms') this.assertSmsAvailable();

    const plan = await this.withUniqueRetry(() =>
      this.dataSource.transaction((tx) =>
        this.createInTransaction(tx, farmId, actor, dto, phone, requested),
      ),
    );

    // After commit: deliver the code, then publish the event.
    let delivery = plan.delivery;
    if (delivery === 'sms' && plan.code) {
      const sent = await this.sendCodeBySms(phone, plan.code, requestingUserId);
      if (!sent) delivery = 'sms_failed';
    }

    const payload: FarmMemberAddedPayload = {
      farmId,
      memberId: plan.memberId,
      userId: plan.userId,
      role: plan.role,
      addedBy: requestingUserId,
      reactivated: plan.reactivated,
    };
    await this.emitSafely(FarmMemberEvents.ADDED, payload);

    const member = await this.getMember(plan.memberId, farmId);
    return {
      member: toMemberResponse(member, {
        userId: actor.userId,
        role: actor.role,
      }),
      loginCode:
        delivery === 'handover' && plan.code
          ? {
              code: formatLoginCode(plan.code.plaintext),
              expiresAt: plan.code.expiresAt,
            }
          : null,
      delivery,
      message: DELIVERY_MESSAGES[delivery],
    };
  }

  private async createInTransaction(
    tx: EntityManager,
    farmId: string,
    actor: FarmMember,
    dto: CreateFarmMemberDto,
    phone: string,
    requested: 'sms' | 'handover',
  ): Promise<CreatePlan> {
    const repo = tx.getRepository(FarmMember);

    let user = await this.usersService.findByPhoneNumber(phone);
    if (!user)
      user = await this.usersService.createFromPhone(
        phone,
        dto.name.trim(),
        tx,
      );

    const existing = await repo.findOne({ where: { farmId, userId: user.id } });
    let member: FarmMember;
    let reactivated = false;

    if (existing) {
      if (existing.removedAt === null) {
        throw new ConflictException(
          'This person is already a member of this farm.',
        );
      }
      existing.removedAt = null;
      existing.removedBy = null;
      existing.role = dto.role;
      existing.notes = dto.notes ?? existing.notes;
      existing.joinedAt = new Date();
      existing.updatedBy = actor.userId;
      member = await repo.save(existing);
      reactivated = true;
    } else {
      member = await repo.save(
        repo.create({
          farmId,
          userId: user.id,
          role: dto.role,
          removedAt: null,
          joinedAt: new Date(),
          createdBy: actor.userId,
          updatedBy: actor.userId,
          notes: dto.notes ?? null,
        }),
      );
    }

    await this.audit.record(tx, {
      farmId,
      actorUserId: actor.userId,
      targetUserId: user.id,
      memberId: member.id,
      action: reactivated
        ? MemberAuditAction.MEMBER_REACTIVATED
        : MemberAuditAction.MEMBER_ADDED,
      after: { role: member.role },
    });

    const { delivery, code } = await this.planLoginCode(
      tx,
      user,
      farmId,
      actor.userId,
      requested,
    );
    return {
      memberId: member.id,
      userId: user.id,
      phone,
      role: member.role,
      reactivated,
      delivery,
      code,
    };
  }

  /**
   * Decides whether a login code is issued, and issues it. Runs inside the
   * caller's transaction so the code and its audit record commit together.
   */
  private async planLoginCode(
    tx: EntityManager,
    user: User,
    farmId: string,
    actorUserId: string,
    requested: 'sms' | 'handover',
  ): Promise<{ delivery: CodeDelivery; code: IssuedCode | null }> {
    if (user.password) return { delivery: 'not_required', code: null };
    if (this.inCooldown(user)) return { delivery: 'recently_sent', code: null };
    if (
      requested === 'handover' &&
      (await this.hasOtherActiveMemberships(tx, user.id, farmId))
    ) {
      return { delivery: 'blocked', code: null };
    }

    const { plaintext, hash } = generateLoginCode();
    const expiresAt = new Date(Date.now() + LOGIN_CODE_TTL_MS);
    await this.usersService.setLoginCode(user.id, hash, expiresAt, tx);
    await this.audit.record(tx, {
      farmId,
      actorUserId,
      targetUserId: user.id,
      action: MemberAuditAction.LOGIN_CODE_ISSUED,
      after: { delivery: requested },
    });
    return { delivery: requested, code: { plaintext, expiresAt } };
  }

  // ===========================================================================
  // LOGIN CODE
  // ===========================================================================

  /** Issues a fresh code for a member who has not set a password yet. */
  async regenerateLoginCode(
    farmId: string,
    memberId: string,
    requestingUserId: string,
    delivery: 'sms' | 'handover' = 'sms',
  ): Promise<RegenerateCodeResult> {
    const actor = await this.verifyAccess(requestingUserId, farmId);
    assertCanManageMembers(actor.role);

    const member = await this.getMember(memberId, farmId);
    assertCanManageMember(actor, member);

    if (member.user.password) {
      throw new ConflictException(
        'This member already has a password. Login codes are for first-time sign-in.',
      );
    }
    if (delivery === 'sms') this.assertSmsAvailable();
    if (this.inCooldown(member.user)) {
      throw new HttpException(
        'A login code was just issued. Please wait a minute before requesting another.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = await this.dataSource.transaction(async (tx) => {
      if (
        delivery === 'handover' &&
        (await this.hasOtherActiveMemberships(tx, member.userId, farmId))
      ) {
        throw new ForbiddenException(
          'This account also has a pending invitation on another farm, so a code cannot be handed over. Send it by SMS instead.',
        );
      }
      const { plaintext, hash } = generateLoginCode();
      const expiresAt = new Date(Date.now() + LOGIN_CODE_TTL_MS);
      await this.usersService.setLoginCode(member.userId, hash, expiresAt, tx);
      await this.audit.record(tx, {
        farmId,
        actorUserId: actor.userId,
        targetUserId: member.userId,
        memberId: member.id,
        action: MemberAuditAction.LOGIN_CODE_ISSUED,
        after: { delivery, regenerated: true },
      });
      return { plaintext, expiresAt };
    });

    if (delivery === 'sms') {
      const phone = member.user.phoneNumber;
      if (!phone) {
        return {
          delivery: 'handover',
          loginCode: {
            code: formatLoginCode(code.plaintext),
            expiresAt: code.expiresAt,
          },
          expiresAt: code.expiresAt,
          message: DELIVERY_MESSAGES.handover,
        };
      }
      const sent = await this.sendCodeBySms(phone, code, requestingUserId);
      const result: CodeDelivery = sent ? 'sms' : 'sms_failed';
      return {
        delivery: result,
        loginCode: null,
        expiresAt: code.expiresAt,
        message: DELIVERY_MESSAGES[result],
      };
    }
    return {
      delivery: 'handover',
      loginCode: {
        code: formatLoginCode(code.plaintext),
        expiresAt: code.expiresAt,
      },
      expiresAt: code.expiresAt,
      message: DELIVERY_MESSAGES.handover,
    };
  }

  // ===========================================================================
  // READ
  // ===========================================================================

  /** Compatible with the old API: every active member, owners first. */
  async getMembers(
    farmId: string,
    requestingUserId: string,
  ): Promise<FarmMemberResponse[]> {
    return (await this.listMembers(farmId, requestingUserId)).items;
  }
  async findActiveMembersForNotification(
    farmId: string,
  ): Promise<FarmMember[]> {
    return this.memberRepo.find({
      where: {
        farmId,
        removedAt: IsNull(),
      },
      relations: ['user'],
    });
  }

  /** Active members, owners first then by name, with optional role filter and paging. */
  async listMembers(
    farmId: string,
    requestingUserId: string,
    opts: MemberListOptions = {},
  ): Promise<{ items: FarmMemberResponse[]; total: number }> {
    const viewer = await this.verifyAccess(requestingUserId, farmId);

    const members = await this.memberRepo.find({
      where: {
        farmId,
        removedAt: IsNull(),
        ...(opts.role ? { role: opts.role } : {}),
      },
      relations: ['user'],
    });
    members.sort(
      (a, b) =>
        ROLE_RANK[a.role] - ROLE_RANK[b.role] ||
        (a.user.fullName ?? '').localeCompare(b.user.fullName ?? ''),
    );

    const offset = Math.max(0, opts.offset ?? 0);
    const limit = Math.min(Math.max(opts.limit ?? 1000, 1), 1000);
    const page = members.slice(offset, offset + limit);
    return {
      items: page.map((m) =>
        toMemberResponse(m, { userId: viewer.userId, role: viewer.role }),
      ),
      total: members.length,
    };
  }

  async getMemberSummary(
    farmId: string,
    requestingUserId: string,
  ): Promise<{ total: number; byRole: Record<FarmMemberRole, number> }> {
    const actor = await this.verifyAccess(requestingUserId, farmId);
    assertCanManageMembers(actor.role);

    const members = await this.memberRepo.find({
      where: { farmId, removedAt: IsNull() },
      select: ['role'],
    });
    const byRole: Record<FarmMemberRole, number> = {
      [FarmMemberRole.OWNER]: 0,
      [FarmMemberRole.MANAGER]: 0,
      [FarmMemberRole.WORKER]: 0,
    };
    for (const member of members) byRole[member.role]++;
    return { total: members.length, byRole };
  }

  /** Returns ACTIVE membership only. Removed members are not returned by normal operations. */
  async getMember(memberId: string, farmId: string): Promise<FarmMember> {
    const member = await this.memberRepo.findOne({
      where: { id: memberId, farmId, removedAt: IsNull() },
      relations: ['user'],
    });
    if (!member) throw new NotFoundException('Active farm member not found');
    return member;
  }

  /** One member as the requesting user is allowed to see them (workers get masked phone numbers). */
  async getMemberView(
    farmId: string,
    memberId: string,
    requestingUserId: string,
  ): Promise<FarmMemberResponse> {
    const viewer = await this.verifyAccess(requestingUserId, farmId);
    const member = await this.getMember(memberId, farmId);
    return toMemberResponse(member, {
      userId: viewer.userId,
      role: viewer.role,
    });
  }

  /** Membership history for the farm (owner-only at the controller). */
  async getAudit(
    farmId: string,
    requestingUserId: string,
    q: { limit: number; offset: number; targetUserId?: string },
  ) {
    await this.verifyAccess(requestingUserId, farmId, FarmMemberRole.OWNER);
    return this.audit.list(farmId, q);
  }

  // ===========================================================================
  // UPDATE / REMOVE
  // ===========================================================================

  async updateMember(
    farmId: string,
    memberId: string,
    requestingUserId: string,
    dto: UpdateFarmMemberDto,
  ): Promise<FarmMemberResponse> {
    const actor = await this.verifyAccess(requestingUserId, farmId);
    assertCanManageMembers(actor.role);

    const change = await this.dataSource.transaction(async (tx) => {
      const member = await this.lockActiveMember(tx, memberId, farmId);
      assertCanManageMember(actor, member);

      const fromRole = member.role;
      let roleChanged = false;

      if (dto.role !== undefined && dto.role !== member.role) {
        assertCanAssignRole(actor, member, dto.role);
        member.role = dto.role;
        roleChanged = true;
      }
      const notesChanged =
        dto.notes !== undefined && dto.notes !== member.notes;
      if (notesChanged) member.notes = dto.notes as string;

      if (roleChanged || notesChanged) {
        member.updatedBy = actor.userId;
        await tx.save(member);
      }
      if (roleChanged) {
        await this.audit.record(tx, {
          farmId,
          actorUserId: actor.userId,
          targetUserId: member.userId,
          memberId: member.id,
          action: MemberAuditAction.ROLE_CHANGED,
          before: { role: fromRole },
          after: { role: member.role },
        });
      }
      if (notesChanged) {
        await this.audit.record(tx, {
          farmId,
          actorUserId: actor.userId,
          targetUserId: member.userId,
          memberId: member.id,
          action: MemberAuditAction.NOTES_CHANGED,
        });
      }
      return roleChanged
        ? { userId: member.userId, from: fromRole, to: member.role }
        : null;
    });

    if (change) {
      const payload: FarmMemberRoleChangedPayload = {
        farmId,
        memberId,
        userId: change.userId,
        from: change.from,
        to: change.to,
        changedBy: actor.userId,
      };
      await this.emitSafely(FarmMemberEvents.ROLE_CHANGED, payload);
    }
    return this.getMemberView(farmId, memberId, requestingUserId);
  }

  /** Soft-removes a member. Owners cannot be removed (transfer ownership first); nobody removes themselves here. */
  async removeMember(
    farmId: string,
    memberId: string,
    requestingUserId: string,
    reason?: string,
  ): Promise<void> {
    const actor = await this.verifyAccess(requestingUserId, farmId);
    assertCanManageMembers(actor.role);

    const removed = await this.dataSource.transaction(async (tx) => {
      const member = await this.lockActiveMember(tx, memberId, farmId);
      if (member.userId === requestingUserId) {
        throw new ForbiddenException(
          'You cannot remove yourself from the farm.',
        );
      }
      assertCanManageMember(actor, member);

      member.removedAt = new Date();
      member.removedBy = actor.userId;
      member.updatedBy = actor.userId;
      await tx.save(member);
      await this.audit.record(tx, {
        farmId,
        actorUserId: actor.userId,
        targetUserId: member.userId,
        memberId: member.id,
        action: MemberAuditAction.MEMBER_REMOVED,
        before: { role: member.role },
        reason: reason ?? null,
      });
      return member;
    });

    const payload: FarmMemberRemovedPayload = {
      farmId,
      memberId,
      userId: removed.userId,
      role: removed.role,
      removedBy: actor.userId,
      reason: reason ?? null,
    };
    await this.emitSafely(FarmMemberEvents.REMOVED, payload);
  }

  // ===========================================================================
  // FARM CREATION HOOK
  // ===========================================================================

  /**
   * Called from FarmsService.create() inside the farm-creation transaction.
   * The database guarantees there is never more than one active owner.
   */
  async addOwnerAsMember(
    farmId: string,
    ownerId: string,
    manager: EntityManager,
  ): Promise<FarmMember> {
    const repo = manager.getRepository(FarmMember);
    const existing = await repo.findOne({ where: { farmId, userId: ownerId } });

    if (existing) {
      if (
        existing.removedAt !== null ||
        existing.role !== FarmMemberRole.OWNER
      ) {
        existing.removedAt = null;
        existing.removedBy = null;
        existing.role = FarmMemberRole.OWNER;
        existing.updatedBy = ownerId;
        const saved = await repo.save(existing);
        await this.audit.record(manager, {
          farmId,
          actorUserId: ownerId,
          targetUserId: ownerId,
          memberId: saved.id,
          action: MemberAuditAction.MEMBER_REACTIVATED,
          after: { role: FarmMemberRole.OWNER },
        });
        return saved;
      }
      return existing; // already correctly associated
    }

    const member = await repo.save(
      repo.create({
        farmId,
        userId: ownerId,
        role: FarmMemberRole.OWNER,
        removedAt: null,
        joinedAt: new Date(),
        createdBy: ownerId,
        updatedBy: ownerId,
      }),
    );
    await this.audit.record(manager, {
      farmId,
      actorUserId: ownerId,
      targetUserId: ownerId,
      memberId: member.id,
      action: MemberAuditAction.MEMBER_ADDED,
      after: { role: FarmMemberRole.OWNER },
    });
    return member;
  }

  /**
   * Call before deleting a user account: the farm_members foreign key cascades,
   * so deleting an owner would otherwise leave their farms with no owner.
   */
  async assertUserHasNoOwnedFarms(userId: string): Promise<void> {
    const owned = await this.memberRepo.count({
      where: { userId, role: FarmMemberRole.OWNER, removedAt: IsNull() },
    });
    if (owned > 0) {
      throw new ConflictException(
        'This user still owns one or more farms. Transfer ownership before deleting the account.',
      );
    }
  }

  // ===========================================================================
  // ACCESS (signatures unchanged: guards and other modules call these)
  // ===========================================================================

  /**
   * Central farm-access check.
   * IMPORTANT: authorization is based on FarmMember, not Farm.ownerId.
   */
  async verifyAccess(
    userId: string,
    farmId: string,
    requiredRoles?: FarmMemberRole | FarmMemberRole[],
  ): Promise<FarmMember> {
    const member = await this.memberRepo.findOne({
      where: { userId, farmId, removedAt: IsNull() },
      // removedAt is selected so FarmMember.isActive is correct on this entity.
      select: ['id', 'userId', 'farmId', 'role', 'removedAt'],
    });

    if (!member) {
      throw new ForbiddenException('You do not have access to this farm.');
    }

    if (requiredRoles) {
      const allowed = Array.isArray(requiredRoles)
        ? requiredRoles
        : [requiredRoles];
      // Owner has full authority within their farm.
      if (
        member.role !== FarmMemberRole.OWNER &&
        !allowed.includes(member.role)
      ) {
        throw new ForbiddenException(
          `This action requires ${allowed.join(' or ')}.`,
        );
      }
    }
    return member;
  }

  async assertAccess(userId: string, farmId: string): Promise<void> {
    const member = await this.memberRepo.findOne({
      where: { userId, farmId, removedAt: IsNull() },
      select: ['id'],
    });
    if (!member) {
      throw new ForbiddenException('You do not have access to this farm.');
    }
  }

  /** False when access is denied. A database error also denies (fail closed) but is logged. */
  async hasRole(
    userId: string,
    farmId: string,
    roles: FarmMemberRole | FarmMemberRole[],
  ): Promise<boolean> {
    try {
      await this.verifyAccess(userId, farmId, roles);
      return true;
    } catch (err) {
      if (!(err instanceof ForbiddenException)) {
        this.logger.error(
          `Role check failed for user ${userId} on farm ${farmId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      return false;
    }
  }

  async findAccessibleFarms(
    userId: string,
  ): Promise<
    Array<{ farm: Farm; role: FarmMemberRole; joinedAt: Date | null }>
  > {
    const memberships = await this.memberRepo.find({
      where: { userId, removedAt: IsNull() },
      relations: ['farm'],
      order: { joinedAt: 'DESC' },
    });
    return memberships.map((m) => ({
      farm: m.farm,
      role: m.role,
      joinedAt: m.joinedAt,
    }));
  }

  async findMember(userId: string, farmId: string): Promise<FarmMember | null> {
    return this.memberRepo.findOne({
      where: { userId, farmId, removedAt: IsNull() },
    });
  }

  // ===========================================================================
  // INTERNALS
  // ===========================================================================

  private assertSmsAvailable(): void {
    if (!this.notifier) {
      throw new ServiceUnavailableException(
        'SMS delivery of login codes is not configured. Use delivery "handover" for now.',
      );
    }
  }

  private inCooldown(user: User): boolean {
    if (!user.loginCodeExpiresAt) return false;
    const issuedAt = user.loginCodeExpiresAt.getTime() - LOGIN_CODE_TTL_MS;
    return Date.now() - issuedAt < LOGIN_CODE_COOLDOWN_MS;
  }

  private async hasOtherActiveMemberships(
    db: EntityManager,
    userId: string,
    farmId: string,
  ): Promise<boolean> {
    const count = await db
      .getRepository(FarmMember)
      .count({ where: { userId, farmId: Not(farmId), removedAt: IsNull() } });
    return count > 0;
  }

  private async lockActiveMember(
    tx: EntityManager,
    memberId: string,
    farmId: string,
  ): Promise<FarmMember> {
    const member = await tx
      .getRepository(FarmMember)
      .createQueryBuilder('m')
      .setLock('pessimistic_write')
      .where(
        'm.id = :memberId AND m.farmId = :farmId AND m.removedAt IS NULL',
        { memberId, farmId },
      )
      .getOne();
    if (!member) throw new NotFoundException('Active farm member not found');
    return member;
  }

  /**
   * Two requests adding the same new phone number at once collide on a unique
   * index (a 500 before). Retry once: the second attempt finds the row the
   * first created and returns a clean 409 ("already a member") or succeeds.
   */
  private async withUniqueRetry<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
    }
    try {
      return await fn();
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException(
          'Another request changed this member at the same time. Please try again.',
        );
      }
      throw err;
    }
  }

  /** Never throws: the member is already added, a delivery failure is reported, not fatal. */
  private async sendCodeBySms(
    phone: string,
    code: IssuedCode,
    inviterUserId: string,
  ): Promise<boolean> {
    try {
      const inviter = await this.dataSource
        .getRepository(User)
        .findOne({ where: { id: inviterUserId }, select: ['id', 'fullName'] });
      await (this.notifier as MemberNotifier).sendLoginCode({
        phone,
        code: formatLoginCode(code.plaintext),
        expiresAt: code.expiresAt,
        invitedByName: inviter?.fullName ?? undefined,
      });
      return true;
    } catch (err) {
      this.logger.error(
        `Login code SMS failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return false;
    }
  }

  private async emitSafely(name: string, payload: object): Promise<void> {
    try {
      await this.eventEmitter.emitAsync(name, payload);
    } catch (err) {
      this.logger.error(
        `Listener failed for ${name}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
