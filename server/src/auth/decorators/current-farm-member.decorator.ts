// auth/decorators/current-farm-member.decorator.ts
import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import type { FarmMember } from '../../farm-members/entities/farm-member.entity';

/**
 * The caller's membership of the farm in this request, as verified by
 * FarmAccessGuard / FarmRoleGuard (they share it through request.farmMember).
 *
 * Fails loudly if used on a route the guard does not protect, so a missing
 * @UseGuards(FarmAccessGuard) can never silently skip the access check.
 */
export const CurrentFarmMember = createParamDecorator(
  (_data: unknown, context: ExecutionContext): FarmMember => {
    const member = context.switchToHttp().getRequest().farmMember as
      FarmMember | undefined;

    if (!member) {
      throw new InternalServerErrorException(
        '@CurrentFarmMember() requires FarmAccessGuard or FarmRoleGuard on this route',
      );
    }

    return member;
  },
);