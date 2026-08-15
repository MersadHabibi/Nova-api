import { Transform } from 'class-transformer';
import { IsEmail, IsIn } from 'class-validator';

export class CreateWorkspaceEmailInviteDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail()
  email: string;

  @IsIn(['admin', 'member'])
  role: 'admin' | 'member';
}

export class CreateBoardEmailInviteDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail()
  email: string;

  @IsIn(['admin', 'member'])
  role: 'admin' | 'member';
}
