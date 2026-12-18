// farm-members/dtos/update-farm-member.dto.ts

import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { FarmMemberRole } from '../entities/farm-member.entity';

export class UpdateFarmMemberDto {
  /** Owners are never assigned here: use an ownership transfer. */
  @IsIn([FarmMemberRole.MANAGER, FarmMemberRole.WORKER])
  @IsOptional()
  role?: FarmMemberRole;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}