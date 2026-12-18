// farm-members/member-response.mapper.ts

import { FarmMember, FarmMemberRole } from './entities/farm-member.entity';
import { User } from '../users/entities/user.entity';
import { maskPhone } from './phone.util';
import { MAX_LOGIN_CODE_ATTEMPTS } from '../auth/login-code.constants';

/** locked: too many wrong code guesses; the owner or a manager must send a new code. */
export type MemberStatus =
  | 'active'
  | 'pending-login'
  | 'expired-code'
  | 'locked';

export interface FarmMemberResponse {
  id: string;
  userId: string;
  farmId: string;
  role: FarmMemberRole;
  status: MemberStatus;
  joinedAt: Date | null;
  notes: string | null;
  user: {
    id: string;
    fullName: string;
    /** Masked (+2547•••••678) when the viewer is a worker looking at someone else. */
    phoneNumber: string | null;
  };
}

export interface Viewer {
  userId: string;
  role: FarmMemberRole;
}

/**
 * Never exposes password or code hashes. Workers see colleagues' phone numbers
 * masked; owners and managers (and anyone looking at themselves) see them in full.
 */
export function toMemberResponse(
  member: FarmMember,
  viewer?: Viewer,
): FarmMemberResponse {
  const mask =
    !!viewer &&
    viewer.role === FarmMemberRole.WORKER &&
    viewer.userId !== member.userId;
  return {
    id: member.id,
    userId: member.userId,
    farmId: member.farmId,
    role: member.role,
    status: computeStatus(member.user),
    joinedAt: member.joinedAt,
    notes: member.notes,
    user: {
      id: member.user.id,
      fullName: member.user.fullName ?? 'Unnamed',
      phoneNumber: member.user.phoneNumber
        ? mask
          ? maskPhone(member.user.phoneNumber)
          : member.user.phoneNumber
        : null,
    },
  };
}

function computeStatus(user: User): MemberStatus {
  if (user.password) return 'active';

  if (!user.loginCodeHash || !user.loginCodeExpiresAt) {
    return 'pending-login';
  }

  if (user.loginCodeExpiresAt.getTime() <= Date.now()) {
    return 'expired-code';
  }

  if ((user.loginCodeAttempts ?? 0) >= MAX_LOGIN_CODE_ATTEMPTS) {
    return 'locked';
  }

  return 'pending-login';
}
