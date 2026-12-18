// farm-members/events/farm-member.events.ts
//
// Published AFTER the change commits, so other modules can react (welcome SMS,
// reassign tasks, revoke subscriptions) without this module knowing about them.

import { FarmMemberRole } from '../entities/farm-member.entity';

export const FarmMemberEvents = {
  ADDED: 'farm-member.added',
  ROLE_CHANGED: 'farm-member.role_changed',
  REMOVED: 'farm-member.removed',
  OWNERSHIP_TRANSFERRED: 'farm-member.ownership_transferred',
} as const;

export interface FarmMemberAddedPayload {
  farmId: string;
  memberId: string;
  userId: string;
  role: FarmMemberRole;
  addedBy: string;
  reactivated: boolean;
}

export interface FarmMemberRoleChangedPayload {
  farmId: string;
  memberId: string;
  userId: string;
  from: FarmMemberRole;
  to: FarmMemberRole;
  changedBy: string;
}

export interface FarmMemberRemovedPayload {
  farmId: string;
  memberId: string;
  userId: string;
  role: FarmMemberRole;
  removedBy: string;
  reason: string | null;
}

export interface OwnershipTransferredPayload {
  farmId: string;
  fromUserId: string;
  toUserId: string;
}