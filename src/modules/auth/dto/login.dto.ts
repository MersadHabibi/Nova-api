import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
