import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FarmMembersService } from '../../farm-members/farm-members.service';
import { resolveFarmMember } from '../utils/farm-guard.util';

@Injectable()
export class FarmAccessGuard implements CanActivate {
  constructor(private readonly farmMembersService: FarmMembersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    // Errors propagate on purpose: a real DB failure must not look like "not a
    // member", and verifyAccess already throws a specific 403 when access is denied.
    const member = await resolveFarmMember(request, this.farmMembersService);
    return member !== null;
  }
}