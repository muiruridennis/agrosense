
import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class LoginWithCodeDto {
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @Length(6, 8, { message: 'Code must be 6 characters' })
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'Code contains invalid characters',
  })
  code!: string;
}