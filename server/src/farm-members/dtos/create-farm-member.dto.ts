// farm-members/dtos/create-farm-member.dto.ts

import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { FarmMemberRole } from '../entities/farm-member.entity';

export class CreateFarmMemberDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  /** A mobile number (local or international format); normalized to E.164. Landlines are rejected. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  phone!: string;

  @IsEnum(FarmMemberRole)
  role!: FarmMemberRole;

  /**
   * How a first-time login code reaches the member.
   *  - 'sms' (default): sent to the member's phone; never shown to you.
   *  - 'handover': shown to you once, to give the member in person. Only allowed
   *    for accounts that exist only on this farm. Recorded in the audit log.
   */
  @IsOptional()
  @IsIn(['sms', 'handover'])
  delivery?: 'sms' | 'handover';

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}