import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FarmMembersService } from '../../farm-members/farm-members.service';
import { FarmMemberRole } from '../../farm-members/entities/farm-member.entity';
import { roleSatisfies } from '../../farm-members/member-policy';
import { resolveFarmMember } from '../utils/farm-guard.util';

export const REQUIRED_ROLES_KEY = 'requiredRoles';
export const RequiredRoles = (...roles: FarmMemberRole[]) =>
  SetMetadata(REQUIRED_ROLES_KEY, roles);

@Injectable()
export class FarmRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly farmMembersService: FarmMembersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Handler first, then class: a class-level @RequiredRoles used to be ignored.
    const requiredRoles = this.reflector.getAllAndOverride<FarmMemberRole[]>(
      REQUIRED_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Membership is ALWAYS required, even when no roles are listed. This guard
    // used to return true without checking anything in that case, so a route
    // using it alone was open to any signed-in user.
    const request = context.switchToHttp().getRequest();
    const member = await resolveFarmMember(request, this.farmMembersService);
    if (!member) return false;

    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !roleSatisfies(member.role, requiredRoles)
    ) {
      throw new ForbiddenException(
        `This action requires ${requiredRoles.join(' or ')}.`,
      );
    }
    return true;
  }
}
