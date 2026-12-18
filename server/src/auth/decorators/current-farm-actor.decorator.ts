// auth/decorators/current-farm-actor.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { FarmMember } from '../../farm-members/entities/farm-member.entity';

export interface RecordActor {
  id: string;
  role: FarmMember['role'];
  name: string;
}

/**
 * Requires FarmAccessGuard (or FarmRoleGuard) to have run first — they're
 * what attach `request.farmMember`. Using this decorator on a route with
 * neither guard will throw, which is the right failure mode: better than
 * silently returning an actor with no real role behind it.
 */
export const CurrentFarmActor = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): RecordActor => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    const member: FarmMember | undefined = request.farmMember;

    if (!user || !member) {
      throw new Error(
        'CurrentFarmActor requires FarmAccessGuard or FarmRoleGuard to run first',
      );
    }

    return {
      id: user.id,
      role: member.role,
      name: user.fullName,
    };
  },
);
