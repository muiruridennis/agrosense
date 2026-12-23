import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ConfirmReceiptDto {
  /** Who actually received the goods. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  receivedByName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  receivedByPhone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}

export class DisputeReceiptDto {
  /** What is wrong (short delivery, damaged eggs, wrong item...). Required. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  notes!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  receivedByName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  receivedByPhone?: string | null;
}
