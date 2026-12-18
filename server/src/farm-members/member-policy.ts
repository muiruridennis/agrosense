// farm-members/member-policy.ts
//
// Who may do what to whom. Pure functions with no database access, so the whole
// matrix is unit-testable. They throw Nest exceptions, matching the old messages.

import { ForbiddenException } from '@nestjs/common';
import { FarmMemberRole } from './entities/farm-member.entity';

export interface PolicyActor {
  role: FarmMemberRole;
  userId: string;
}

export interface PolicyTarget {
  role: FarmMemberRole;
  userId: string;
}
/**
 * Does a member with `role` satisfy a route that requires one of `required`?
 * The owner has full authority within their farm, so owners always pass.
 * Used by verifyAccess and FarmRoleGuard so there is exactly one rule.
 */
export function roleSatisfies(
  role: FarmMemberRole,
  required: FarmMemberRole | FarmMemberRole[],
): boolean {
  const allowed = Array.isArray(required) ? required : [required];
  return role === FarmMemberRole.OWNER || allowed.includes(role);
}

/** Owner and manager may manage members; workers may not. */
export function assertCanManageMembers(actorRole: FarmMemberRole): void {
  if (actorRole === FarmMemberRole.WORKER) {
    throw new ForbiddenException(
      'You do not have permission to manage members',
    );
  }
}

/** Owner may add managers and workers; managers may add workers; nobody adds an owner. */
export function assertCanAddRole(
  actorRole: FarmMemberRole,
  newRole: FarmMemberRole,
): void {
  assertCanManageMembers(actorRole);

  if (newRole === FarmMemberRole.OWNER) {
    throw new ForbiddenException(
      'Owners cannot be added directly. Use ownership transfer.',
    );
  }
  if (
    actorRole === FarmMemberRole.MANAGER &&
    newRole !== FarmMemberRole.WORKER
  ) {
    throw new ForbiddenException('Managers can only add workers');
  }
}

/**
 * May `actor` change or remove `target`?
 * Owners are immutable here. Managers act only on workers. Nobody acts on themselves.
 */
export function assertCanManageMember(
  actor: PolicyActor,
  target: PolicyTarget,
): void {
  assertCanManageMembers(actor.role);

  if (target.role === FarmMemberRole.OWNER) {
    throw new ForbiddenException(
      'The owner cannot be modified here. Use ownership transfer.',
    );
  }
  if (actor.role === FarmMemberRole.MANAGER) {
    if (target.role !== FarmMemberRole.WORKER) {
      throw new ForbiddenException('Managers can only manage workers');
    }
    if (target.userId === actor.userId) {
      throw new ForbiddenException('You cannot modify your own membership');
    }
  }
}

/** May `actor` give `target` the role `newRole`? Only owners assign roles, and never "owner". */
export function assertCanAssignRole(
  actor: PolicyActor,
  target: PolicyTarget,
  newRole: FarmMemberRole,
): void {
  assertCanManageMember(actor, target);

  if (newRole === FarmMemberRole.OWNER) {
    throw new ForbiddenException(
      'Owner role cannot be assigned directly. Use ownership transfer.',
    );
  }
  if (
    actor.role === FarmMemberRole.MANAGER &&
    newRole !== FarmMemberRole.WORKER
  ) {
    throw new ForbiddenException('Managers can only assign the worker role');
  }
}
