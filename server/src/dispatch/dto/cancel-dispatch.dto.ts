import { IsString, MaxLength, MinLength } from 'class-validator';

/** Used to cancel a draft or ready dispatch, and to void a released one. */
export class CancelDispatchDto {
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}
