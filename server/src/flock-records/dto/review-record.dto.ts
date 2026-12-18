// flock-records/dtos/review-record.dto.ts

import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum ReviewDecision {
  APPROVE = 'approve',
  FLAG = 'flag',
}

export class ReviewRecordDto {
  @IsEnum(ReviewDecision)
  decision!: ReviewDecision;

  /**
   * Required when flagging, forbidden when approving — same pattern as
   * cullingReason in validateCulling(). Enforced in the service, not here,
   * since the DTO can't see `decision` context validators cleanly.
   */
  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;
}