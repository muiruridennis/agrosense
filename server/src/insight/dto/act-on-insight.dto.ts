// insight/dto/act-on-insight.dto.ts

import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ActOnInsightDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}