import { Board } from './board.entity';
import { BoardColumn } from './board-column.entity';
import { Card } from './card.entity';
import { EmailInvite } from './email-invite.entity';
import { InviteLink } from './invite-link.entity';
import { User } from './user.entity';
import { WorkspaceMemberBoard } from './workspace-member-board.entity';
import { WorkspaceMember } from './workspace-member.entity';
import { Workspace } from './workspace.entity';

export const entities = [
  User,
  Workspace,
  Board,
  BoardColumn,
  Card,
  WorkspaceMember,
  WorkspaceMemberBoard,
  EmailInvite,
  InviteLink,
];

export { Board } from './board.entity';
export { BoardColumn } from './board-column.entity';
export { Card } from './card.entity';
export { EmailInvite } from './email-invite.entity';
export { InviteLink } from './invite-link.entity';
export { User } from './user.entity';
export { WorkspaceMemberBoard } from './workspace-member-board.entity';
export { WorkspaceMember } from './workspace-member.entity';
export { Workspace } from './workspace.entity';
