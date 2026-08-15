import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BoardRole } from '../../common/enums/board-role.enum';
import { WorkspaceRole } from '../../common/enums/workspace-role.enum';
import { Board } from '../../database/entities/board.entity';
import { WorkspaceMemberBoard } from '../../database/entities/workspace-member-board.entity';
import { WorkspaceMember } from '../../database/entities/workspace-member.entity';

export type BoardAccess = {
  board: Board;
  workspaceMember: WorkspaceMember;
  boardMembership: WorkspaceMemberBoard | null;
  canManageBoard: boolean;
  canEditContent: boolean;
};

@Injectable()
export class AccessService {
  constructor(
    @InjectRepository(WorkspaceMember)
    private readonly members: Repository<WorkspaceMember>,
    @InjectRepository(WorkspaceMemberBoard)
    private readonly memberBoards: Repository<WorkspaceMemberBoard>,
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
  ) {}

  isWorkspaceAdmin(role: string) {
    return role === WorkspaceRole.Owner || role === WorkspaceRole.Admin;
  }

  async getWorkspaceMembership(userId: number, workspaceId: number) {
    return this.members.findOne({ where: { userId, workspaceId } });
  }

  async requireWorkspaceMember(userId: number, workspaceId: number) {
    const membership = await this.getWorkspaceMembership(userId, workspaceId);
    if (!membership) {
      throw new NotFoundException();
    }
    return membership;
  }

  async requireWorkspaceAdmin(userId: number, workspaceId: number) {
    const membership = await this.requireWorkspaceMember(userId, workspaceId);
    if (!this.isWorkspaceAdmin(membership.role)) {
      throw new ForbiddenException();
    }
    return membership;
  }

  async requireWorkspaceOwner(userId: number, workspaceId: number) {
    const membership = await this.requireWorkspaceMember(userId, workspaceId);
    if (membership.role !== WorkspaceRole.Owner) {
      throw new ForbiddenException();
    }
    return membership;
  }

  async getBoardAccess(
    userId: number,
    boardId: number,
  ): Promise<BoardAccess | null> {
    const board = await this.boards.findOne({ where: { id: boardId } });
    if (!board) {
      return null;
    }

    const workspaceMember = await this.getWorkspaceMembership(
      userId,
      board.workspaceId,
    );
    if (!workspaceMember) {
      return null;
    }

    const boardMembership = await this.memberBoards.findOne({
      where: { workspaceMemberId: workspaceMember.id, boardId },
    });

    const canManageBoard =
      this.isWorkspaceAdmin(workspaceMember.role) ||
      boardMembership?.role === BoardRole.Admin;
    const canView =
      this.isWorkspaceAdmin(workspaceMember.role) || Boolean(boardMembership);
    const canEditContent = canManageBoard || Boolean(boardMembership);

    if (!canView) {
      return null;
    }

    return {
      board,
      workspaceMember,
      boardMembership,
      canManageBoard,
      canEditContent,
    };
  }

  async requireBoardView(userId: number, boardId: number) {
    const access = await this.getBoardAccess(userId, boardId);
    if (!access) {
      throw new NotFoundException();
    }
    return access;
  }

  async requireBoardManage(userId: number, boardId: number) {
    const access = await this.requireBoardView(userId, boardId);
    if (!access.canManageBoard) {
      throw new ForbiddenException();
    }
    return access;
  }

  async requireBoardContent(userId: number, boardId: number) {
    const access = await this.requireBoardView(userId, boardId);
    if (!access.canEditContent) {
      throw new ForbiddenException();
    }
    return access;
  }
}
