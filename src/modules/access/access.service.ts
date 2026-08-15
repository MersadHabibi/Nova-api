import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { BoardRole } from '../../common/enums/board-role.enum';
import { WorkspaceRole } from '../../common/enums/workspace-role.enum';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import {
  boards,
  workspaceMemberBoards,
  workspaceMembers,
  type Board,
  type WorkspaceMember,
  type WorkspaceMemberBoard,
} from '../../database/schema';

export type BoardAccess = {
  board: Board;
  workspaceMember: WorkspaceMember;
  boardMembership: WorkspaceMemberBoard | null;
  canManageBoard: boolean;
  canEditContent: boolean;
};

@Injectable()
export class AccessService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  isWorkspaceAdmin(role: WorkspaceRole) {
    return role === WorkspaceRole.Owner || role === WorkspaceRole.Admin;
  }

  async getWorkspaceMembership(userId: number, workspaceId: number) {
    return (
      (await this.db.query.workspaceMembers.findFirst({
        where: and(
          eq(workspaceMembers.userId, userId),
          eq(workspaceMembers.workspaceId, workspaceId),
        ),
      })) ?? null
    );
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
    const board =
      (await this.db.query.boards.findFirst({
        where: eq(boards.id, boardId),
      })) ?? null;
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

    const boardMembership =
      (await this.db.query.workspaceMemberBoards.findFirst({
        where: and(
          eq(workspaceMemberBoards.workspaceMemberId, workspaceMember.id),
          eq(workspaceMemberBoards.boardId, boardId),
        ),
      })) ?? null;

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
