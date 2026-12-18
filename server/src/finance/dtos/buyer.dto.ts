import { PartialType } from '@nestjs/mapped-types';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBuyerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  /** Any common Kenyan format; stored as +254... */
  @IsString()
  @IsNotEmpty()
  @MaxLength(25)
  phoneNumber!: string;

  /** A second number or a referee, for tracing a buyer who stops answering. */
  @IsOptional()
  @IsString()
  @MaxLength(25)
  alternatePhone?: string;

  /** Optional national ID number. */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  idNumber?: string;

  /** Village, market or stall: where this person can be found. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateBuyerDto extends PartialType(CreateBuyerDto) {}