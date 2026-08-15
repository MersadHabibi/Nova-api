import { IsIn } from 'class-validator';
import { WorkspaceRole } from '../../../common/enums/workspace-role.enum';

export class UpdateMemberRoleDto {
  @IsIn([WorkspaceRole.Admin, WorkspaceRole.Member])
  role: WorkspaceRole.Admin | WorkspaceRole.Member;
}
