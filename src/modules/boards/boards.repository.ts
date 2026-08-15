import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { BoardRole } from '../../common/enums/board-role.enum';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import { returningOne } from '../../database/returning';
import {
  boards,
  users,
  workspaceMemberBoards,
  workspaceMembers,
  type Board,
  type WorkspaceMemberBoard,
} from '../../database/schema';

@Injectable()
export class BoardsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async createWithAdmin(
    workspaceId: number,
    title: string,
    workspaceMemberId: number,
  ) {
    return this.db.transaction(async (tx) => {
      const board = returningOne(
        await tx.insert(boards).values({ workspaceId, title }).returning(),
      );
      await tx.insert(workspaceMemberBoards).values({
        workspaceMemberId,
        boardId: board.id,
        role: BoardRole.Admin,
      });
      return board;
    });
  }

  async findById(id: number) {
    return (
      (await this.db.query.boards.findFirst({
        where: eq(boards.id, id),
      })) ?? null
    );
  }

  async findDetail(id: number) {
    return (
      (await this.db.query.boards.findFirst({
        where: eq(boards.id, id),
        with: {
          columns: {
            with: { cards: true },
          },
        },
      })) ?? null
    );
  }

  async findByWorkspace(workspaceId: number) {
    return this.db.query.boards.findMany({
      where: eq(boards.workspaceId, workspaceId),
    });
  }

  async findAccessibleBoardIds(workspaceMemberId: number) {
    const rows = await this.db.query.workspaceMemberBoards.findMany({
      where: eq(workspaceMemberBoards.workspaceMemberId, workspaceMemberId),
    });
    return rows.map((row) => row.boardId);
  }

  async save(board: Board) {
    return returningOne(
      await this.db
        .update(boards)
        .set({ title: board.title })
        .where(eq(boards.id, board.id))
        .returning(),
    );
  }

  async delete(id: number) {
    await this.db.delete(boards).where(eq(boards.id, id));
  }

  async findMembers(boardId: number) {
    return this.db.query.workspaceMemberBoards.findMany({
      where: eq(workspaceMemberBoards.boardId, boardId),
      with: {
        workspaceMember: {
          with: { user: true },
        },
      },
    });
  }

  async findMember(boardId: number, workspaceMemberId: number) {
    return (
      (await this.db.query.workspaceMemberBoards.findFirst({
        where: and(
          eq(workspaceMemberBoards.boardId, boardId),
          eq(workspaceMemberBoards.workspaceMemberId, workspaceMemberId),
        ),
        with: {
          workspaceMember: {
            with: { user: true },
          },
        },
      })) ?? null
    );
  }

  async addMember(
    workspaceMemberId: number,
    boardId: number,
    role: BoardRole,
  ) {
    return returningOne(
      await this.db
        .insert(workspaceMemberBoards)
        .values({
          workspaceMemberId,
          boardId,
          role,
        })
        .returning(),
    );
  }

  async saveMember(member: WorkspaceMemberBoard) {
    return returningOne(
      await this.db
        .update(workspaceMemberBoards)
        .set({ role: member.role })
        .where(eq(workspaceMemberBoards.id, member.id))
        .returning(),
    );
  }

  async deleteMember(id: number) {
    await this.db
      .delete(workspaceMemberBoards)
      .where(eq(workspaceMemberBoards.id, id));
  }

  async findUserByEmail(email: string) {
    return (
      (await this.db.query.users.findFirst({
        where: eq(users.email, email.toLowerCase()),
      })) ?? null
    );
  }

  async findWorkspaceMember(workspaceId: number, userId: number) {
    return (
      (await this.db.query.workspaceMembers.findFirst({
        where: and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId),
        ),
      })) ?? null
    );
  }
}
