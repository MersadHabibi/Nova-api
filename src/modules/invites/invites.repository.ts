import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { WorkspaceRole } from '../../common/enums/workspace-role.enum';
import { Board } from '../../database/entities/board.entity';
import { EmailInvite } from '../../database/entities/email-invite.entity';
import { InviteLink } from '../../database/entities/invite-link.entity';
import { WorkspaceMemberBoard } from '../../database/entities/workspace-member-board.entity';
import { WorkspaceMember } from '../../database/entities/workspace-member.entity';
import { Workspace } from '../../database/entities/workspace.entity';

@Injectable()
export class InvitesRepository {
  constructor(
    @InjectRepository(EmailInvite)
    private readonly emailInvites: Repository<EmailInvite>,
    @InjectRepository(InviteLink)
    private readonly inviteLinks: Repository<InviteLink>,
    private readonly dataSource: DataSource,
  ) {}

  findPendingEmailInvite(
    email: string,
    workspaceId: number,
    boardId: number | null,
  ) {
    return this.emailInvites.findOne({
      where: {
        email,
        workspaceId,
        boardId: boardId === null ? IsNull() : boardId,
        acceptedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  createEmailInvite(data: {
    token: string;
    email: string;
    workspaceId: number;
    boardId: number | null;
    role: string;
    invitedByUserId: number;
    expiresAt: Date;
  }) {
    return this.emailInvites.save(this.emailInvites.create(data));
  }

  findEmailInviteByToken(token: string) {
    return this.emailInvites.findOne({
      where: { token },
      relations: { workspace: true, board: true },
    });
  }

  saveEmailInvite(invite: EmailInvite) {
    return this.emailInvites.save(invite);
  }

  findActiveLink(workspaceId: number, boardId: number | null) {
    return this.inviteLinks.findOne({
      where: {
        workspaceId,
        boardId: boardId === null ? IsNull() : boardId,
        revokedAt: IsNull(),
      },
    });
  }

  findLinkByToken(token: string) {
    return this.inviteLinks.findOne({
      where: { token },
      relations: { workspace: true, board: true },
    });
  }

  async createLink(data: {
    token: string;
    workspaceId: number;
    boardId: number | null;
    role: string;
    createdByUserId: number;
  }) {
    const existing = await this.findActiveLink(data.workspaceId, data.boardId);
    if (existing) {
      existing.revokedAt = new Date();
      await this.inviteLinks.save(existing);
    }
    return this.inviteLinks.save(this.inviteLinks.create(data));
  }

  saveLink(link: InviteLink) {
    return this.inviteLinks.save(link);
  }

  findWorkspace(id: number) {
    return this.dataSource.getRepository(Workspace).findOne({ where: { id } });
  }

  findBoard(id: number) {
    return this.dataSource.getRepository(Board).findOne({ where: { id } });
  }

  findWorkspaceMember(workspaceId: number, userId: number) {
    return this.dataSource.getRepository(WorkspaceMember).findOne({
      where: { workspaceId, userId },
    });
  }

  async findWorkspaceMemberByEmail(workspaceId: number, email: string) {
    const members = await this.dataSource.getRepository(WorkspaceMember).find({
      where: { workspaceId },
      relations: { user: true },
    });
    return (
      members.find((member) => member.user.email.toLowerCase() === email) ??
      null
    );
  }

  findBoardMembership(workspaceMemberId: number, boardId: number) {
    return this.dataSource.getRepository(WorkspaceMemberBoard).findOne({
      where: { workspaceMemberId, boardId },
    });
  }

  async addWorkspaceMember(
    userId: number,
    workspaceId: number,
    role: string,
  ) {
    const repo = this.dataSource.getRepository(WorkspaceMember);
    return repo.save(repo.create({ userId, workspaceId, role }));
  }

  async addBoardMember(
    workspaceMemberId: number,
    boardId: number,
    role: string,
  ) {
    const repo = this.dataSource.getRepository(WorkspaceMemberBoard);
    return repo.save(
      repo.create({ workspaceMemberId, boardId, role }),
    );
  }

  async acceptBoardInvite(params: {
    userId: number;
    workspaceId: number;
    boardId: number;
    boardRole: string;
  }) {
    return this.dataSource.transaction(async (manager) => {
      const members = manager.getRepository(WorkspaceMember);
      const memberBoards = manager.getRepository(WorkspaceMemberBoard);

      let membership = await members.findOne({
        where: { userId: params.userId, workspaceId: params.workspaceId },
      });
      if (!membership) {
        membership = await members.save(
          members.create({
            userId: params.userId,
            workspaceId: params.workspaceId,
            role: WorkspaceRole.Member,
          }),
        );
      }

      const existingBoard = await memberBoards.findOne({
        where: { workspaceMemberId: membership.id, boardId: params.boardId },
      });
      if (existingBoard) {
        return { alreadyMember: true as const };
      }

      await memberBoards.save(
        memberBoards.create({
          workspaceMemberId: membership.id,
          boardId: params.boardId,
          role: params.boardRole,
        }),
      );
      return { alreadyMember: false as const };
    });
  }
}
