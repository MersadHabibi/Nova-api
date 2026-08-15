import { Transform } from 'class-transformer';
import { IsEmail, IsIn } from 'class-validator';
import { BoardRole } from '../../../common/enums/board-role.enum';
import { BOARD_ROLES } from '../../../common/enums/board-role.enum';

export class AddBoardMemberDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail()
  email: string;

  @IsIn(BOARD_ROLES)
  role: BoardRole;
}
