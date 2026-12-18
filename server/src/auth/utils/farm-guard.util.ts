// auth/guards/farm-guard.util.ts
import { BadRequestException } from '@nestjs/common';
import type { FarmMember } from '../../farm-members/entities/farm-member.entity';
import type { FarmMembersService } from '../../farm-members/farm-members.service';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The caller's membership of the farm in this request, looked up AT MOST ONCE per
 * request (FarmAccessGuard and FarmRoleGuard share it through request.farmMember).
 *
 * Returns null when there is no user or no farm id (the guard then denies).
 * Throws 400 for a malformed farm id: guards run before pipes, so without this a
 * bad id reached Postgres and came back as a 500. Throws 403 (with a specific
 * message) when the caller is not a member.
 */
export async function resolveFarmMember(
  request: any,
  farmMembers: FarmMembersService,
): Promise<FarmMember | null> {
  const user = request.user;
  // Path param first, then body, then query string (e.g. GET /dashboard/flocks?farmId=).
  const farmId =
    request.params?.farmId ?? request.body?.farmId ?? request.query?.farmId;
  if (!user || typeof farmId !== 'string' || farmId === '') return null;

  if (!UUID_RE.test(farmId)) {
    throw new BadRequestException('farmId must be a valid UUID');
  }

  const cached = request.farmMember as FarmMember | undefined;
  if (cached && cached.farmId === farmId && cached.userId === user.id) return cached;

  const member = await farmMembers.verifyAccess(user.id, farmId);
  request.farmMember = member; // what CurrentFarmActor reads
  return member;
}