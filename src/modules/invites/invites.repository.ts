import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { BoardRole } from '../../common/enums/board-role.enum';
import {
  InviteRole,
  WorkspaceRole,
} from '../../common/enums/workspace-role.enum';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import { returningOne } from '../../database/returning';
import {
  boards,
  emailInvites,
  inviteLinks,
  workspaceMemberBoards,
  workspaceMembers,
  workspaces,
  type EmailInvite,
  type InviteLink,
} from '../../database/schema';

@Injectable()
export class InvitesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  findPendingEmailInvite(
    email: string,
    workspaceId: number,
    boardId: number | null,
  ) {
    return this.db.query.emailInvites.findFirst({
      where: and(
        eq(emailInvites.email, email),
        eq(emailInvites.workspaceId, workspaceId),
        boardId === null
          ? isNull(emailInvites.boardId)
          : eq(emailInvites.boardId, boardId),
        isNull(emailInvites.acceptedAt),
        gt(emailInvites.expiresAt, new Date()),
      ),
    }).then((row) => row ?? null);
  }

  async createEmailInvite(data: {
    token: string;
    email: string;
    workspaceId: number;
    boardId: number | null;
    role: InviteRole;
    invitedByUserId: number;
    expiresAt: Date;
  }) {
    return returningOne(
      await this.db.insert(emailInvites).values(data).returning(),
    );
  }

  async findEmailInviteByToken(token: string) {
    return (
      (await this.db.query.emailInvites.findFirst({
        where: eq(emailInvites.token, token),
        with: { workspace: true, board: true },
      })) ?? null
    );
  }

  async saveEmailInvite(invite: EmailInvite) {
    return returningOne(
      await this.db
        .update(emailInvites)
        .set({
          acceptedAt: invite.acceptedAt,
        })
        .where(eq(emailInvites.id, invite.id))
        .returning(),
    );
  }

  findActiveLink(workspaceId: number, boardId: number | null) {
    return this.db.query.inviteLinks
      .findFirst({
        where: and(
          eq(inviteLinks.workspaceId, workspaceId),
          boardId === null
            ? isNull(inviteLinks.boardId)
            : eq(inviteLinks.boardId, boardId),
          isNull(inviteLinks.revokedAt),
        ),
      })
      .then((row) => row ?? null);
  }

  async findLinkByToken(token: string) {
    return (
      (await this.db.query.inviteLinks.findFirst({
        where: eq(inviteLinks.token, token),
        with: { workspace: true, board: true },
      })) ?? null
    );
  }

  async createLink(data: {
    token: string;
    workspaceId: number;
    boardId: number | null;
    role: InviteRole;
    createdByUserId: number;
  }) {
    const existing = await this.findActiveLink(data.workspaceId, data.boardId);
    if (existing) {
      existing.revokedAt = new Date();
      await this.saveLink(existing);
    }
    return returningOne(
      await this.db.insert(inviteLinks).values(data).returning(),
    );
  }

  async saveLink(link: InviteLink) {
    return returningOne(
      await this.db
        .update(inviteLinks)
        .set({ revokedAt: link.revokedAt })
        .where(eq(inviteLinks.id, link.id))
        .returning(),
    );
  }

  async findWorkspace(id: number) {
    return (
      (await this.db.query.workspaces.findFirst({
        where: eq(workspaces.id, id),
      })) ?? null
    );
  }

  async findBoard(id: number) {
    return (
      (await this.db.query.boards.findFirst({
        where: eq(boards.id, id),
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

  async findWorkspaceMemberByEmail(workspaceId: number, email: string) {
    const members = await this.db.query.workspaceMembers.findMany({
      where: eq(workspaceMembers.workspaceId, workspaceId),
      with: { user: true },
    });
    return (
      members.find((member) => member.user.email.toLowerCase() === email) ??
      null
    );
  }

  async findBoardMembership(workspaceMemberId: number, boardId: number) {
    return (
      (await this.db.query.workspaceMemberBoards.findFirst({
        where: and(
          eq(workspaceMemberBoards.workspaceMemberId, workspaceMemberId),
          eq(workspaceMemberBoards.boardId, boardId),
        ),
      })) ?? null
    );
  }

  async addWorkspaceMember(
    userId: number,
    workspaceId: number,
    role: WorkspaceRole,
  ) {
    return returningOne(
      await this.db
        .insert(workspaceMembers)
        .values({ userId, workspaceId, role })
        .returning(),
    );
  }

  async addBoardMember(
    workspaceMemberId: number,
    boardId: number,
    role: BoardRole,
  ) {
    return returningOne(
      await this.db
        .insert(workspaceMemberBoards)
        .values({ workspaceMemberId, boardId, role })
        .returning(),
    );
  }

  async acceptBoardInvite(params: {
    userId: number;
    workspaceId: number;
    boardId: number;
    boardRole: BoardRole;
  }) {
    return this.db.transaction(async (tx) => {
      let membership = await tx.query.workspaceMembers.findFirst({
        where: and(
          eq(workspaceMembers.userId, params.userId),
          eq(workspaceMembers.workspaceId, params.workspaceId),
        ),
      });
      if (!membership) {
        membership = returningOne(
          await tx
            .insert(workspaceMembers)
            .values({
              userId: params.userId,
              workspaceId: params.workspaceId,
              role: WorkspaceRole.Member,
            })
            .returning(),
        );
      }

      const existingBoard = await tx.query.workspaceMemberBoards.findFirst({
        where: and(
          eq(workspaceMemberBoards.workspaceMemberId, membership.id),
          eq(workspaceMemberBoards.boardId, params.boardId),
        ),
      });
      if (existingBoard) {
        return { alreadyMember: true as const };
      }

      await tx.insert(workspaceMemberBoards).values({
        workspaceMemberId: membership.id,
        boardId: params.boardId,
        role: params.boardRole,
      });
      return { alreadyMember: false as const };
    });
  }
}
