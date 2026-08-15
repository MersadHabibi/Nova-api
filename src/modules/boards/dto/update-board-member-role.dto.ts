import { IsIn } from 'class-validator';
import { BoardRole, BOARD_ROLES } from '../../../common/enums/board-role.enum';

export class UpdateBoardMemberRoleDto {
  @IsIn(BOARD_ROLES)
  role: BoardRole;
}
