import { IsIn, IsOptional } from 'class-validator';

export class CreateInviteLinkDto {
  @IsOptional()
  @IsIn(['admin', 'member'])
  role?: 'admin' | 'member';
}
