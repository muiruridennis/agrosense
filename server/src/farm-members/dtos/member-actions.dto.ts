// farm-members/dtos/member-actions.dto.ts

import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class RemoveMemberDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class RegenerateLoginCodeDto {
  /** See CreateFarmMemberDto.delivery. */
  @IsOptional()
  @IsIn(['sms', 'handover'])
  delivery?: 'sms' | 'handover';
}

export class OfferOwnershipTransferDto {
  /** Mobile number of the person who will become the owner. They must already have an active account. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  phone!: string;

  /** Required when owner re-authentication is configured (see OWNER_REAUTH). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  password?: string;
}