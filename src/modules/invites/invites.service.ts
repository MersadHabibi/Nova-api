import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { BoardRole } from '../../common/enums/board-role.enum';
import {
  InviteRole,
  WorkspaceRole,
} from '../../common/enums/workspace-role.enum';
import type { User } from '../../database/schema';
import { AccessService } from '../access/access.service';
import {
  CreateBoardEmailInviteDto,
  CreateWorkspaceEmailInviteDto,
} from './dto/create-email-invite.dto';
import { CreateInviteLinkDto } from './dto/create-invite-link.dto';
import { InvitesRepository } from './invites.repository';

@Injectable()
export class InvitesService {
  constructor(
    private readonly invitesRepository: InvitesRepository,
    private readonly accessService: AccessService,
  ) {}

  async createWorkspaceEmailInvite(
    user: User,
    workspaceId: number,
    dto: CreateWorkspaceEmailInviteDto,
  ) {
    await this.accessService.requireWorkspaceAdmin(user.id, workspaceId);
    const email = dto.email.toLowerCase();
    const existingMember =
      await this.invitesRepository.findWorkspaceMemberByEmail(
        workspaceId,
        email,
      );
    if (existingMember) {
      throw new ConflictException('User is already a workspace member');
    }
    const pending = await this.invitesRepository.findPendingEmailInvite(
      email,
      workspaceId,
      null,
    );
    if (pending) {
      throw new ConflictException('A pending invite already exists');
    }
    const invite = await this.invitesRepository.createEmailInvite({
      token: this.createToken(),
      email,
      workspaceId,
      boardId: null,
      role: dto.role,
      invitedByUserId: user.id,
      expiresAt: this.expiresAt(),
    });
    return this.toInviteCreated(invite.token);
  }

  async createWorkspaceLink(
    user: User,
    workspaceId: number,
    dto: CreateInviteLinkDto,
  ) {
    await this.accessService.requireWorkspaceAdmin(user.id, workspaceId);
    const link = await this.invitesRepository.createLink({
      token: this.createToken(),
      workspaceId,
      boardId: null,
      role: dto.role ?? 'member',
      createdByUserId: user.id,
    });
    return this.toInviteCreated(link.token);
  }

  async revokeWorkspaceLink(user: User, workspaceId: number) {
    await this.accessService.requireWorkspaceAdmin(user.id, workspaceId);
    const link = await this.invitesRepository.findActiveLink(workspaceId, null);
    if (!link) {
      throw new NotFoundException();
    }
    link.revokedAt = new Date();
    await this.invitesRepository.saveLink(link);
  }

  async createBoardEmailInvite(
    user: User,
    boardId: number,
    dto: CreateBoardEmailInviteDto,
  ) {
    const access = await this.accessService.requireBoardManage(user.id, boardId);
    const email = dto.email.toLowerCase();
    const workspaceMember =
      await this.invitesRepository.findWorkspaceMemberByEmail(
        access.board.workspaceId,
        email,
      );
    if (workspaceMember) {
      const boardMembership = await this.invitesRepository.findBoardMembership(
        workspaceMember.id,
        boardId,
      );
      if (boardMembership) {
        throw new ConflictException('User is already a board member');
      }
    }
    const pending = await this.invitesRepository.findPendingEmailInvite(
      email,
      access.board.workspaceId,
      boardId,
    );
    if (pending) {
      throw new ConflictException('A pending invite already exists');
    }
    const invite = await this.invitesRepository.createEmailInvite({
      token: this.createToken(),
      email,
      workspaceId: access.board.workspaceId,
      boardId,
      role: dto.role,
      invitedByUserId: user.id,
      expiresAt: this.expiresAt(),
    });
    return this.toInviteCreated(invite.token);
  }

  async createBoardLink(user: User, boardId: number, dto: CreateInviteLinkDto) {
    const access = await this.accessService.requireBoardManage(user.id, boardId);
    const link = await this.invitesRepository.createLink({
      token: this.createToken(),
      workspaceId: access.board.workspaceId,
      boardId,
      role: dto.role ?? 'member',
      createdByUserId: user.id,
    });
    return this.toInviteCreated(link.token);
  }

  async revokeBoardLink(user: User, boardId: number) {
    const access = await this.accessService.requireBoardManage(user.id, boardId);
    const link = await this.invitesRepository.findActiveLink(
      access.board.workspaceId,
      boardId,
    );
    if (!link) {
      throw new NotFoundException();
    }
    link.revokedAt = new Date();
    await this.invitesRepository.saveLink(link);
  }

  async preview(token: string) {
    const emailInvite =
      await this.invitesRepository.findEmailInviteByToken(token);
    if (emailInvite) {
      if (emailInvite.acceptedAt) {
        throw new ConflictException('Invite already accepted');
      }
      if (emailInvite.expiresAt <= new Date()) {
        throw new BadRequestException('Invite expired');
      }
      return {
        type: 'email' as const,
        target: emailInvite.boardId ? ('board' as const) : ('workspace' as const),
        role: emailInvite.role,
        workspaceTitle: emailInvite.workspace.title,
        boardTitle: emailInvite.board?.title ?? null,
      };
    }

    const link = await this.invitesRepository.findLinkByToken(token);
    if (!link) {
      throw new NotFoundException();
    }
    if (link.revokedAt) {
      throw new BadRequestException('Invite link has been revoked');
    }
    return {
      type: 'link' as const,
      target: link.boardId ? ('board' as const) : ('workspace' as const),
      role: link.role,
      workspaceTitle: link.workspace.title,
      boardTitle: link.board?.title ?? null,
    };
  }

  async accept(user: User, token: string) {
    const emailInvite =
      await this.invitesRepository.findEmailInviteByToken(token);
    if (emailInvite) {
      if (emailInvite.acceptedAt) {
        throw new ConflictException('Invite already accepted');
      }
      if (emailInvite.expiresAt <= new Date()) {
        throw new BadRequestException('Invite expired');
      }
      if (user.email.toLowerCase() !== emailInvite.email.toLowerCase()) {
        throw new BadRequestException('Invite email does not match');
      }
      await this.applyInvite({
        userId: user.id,
        workspaceId: emailInvite.workspaceId,
        boardId: emailInvite.boardId,
        role: emailInvite.role,
      });
      emailInvite.acceptedAt = new Date();
      await this.invitesRepository.saveEmailInvite(emailInvite);
      return { ok: true };
    }

    const link = await this.invitesRepository.findLinkByToken(token);
    if (!link) {
      throw new NotFoundException();
    }
    if (link.revokedAt) {
      throw new BadRequestException('Invite link has been revoked');
    }
    await this.applyInvite({
      userId: user.id,
      workspaceId: link.workspaceId,
      boardId: link.boardId,
      role: link.role,
    });
    return { ok: true };
  }

  private async applyInvite(params: {
    userId: number;
    workspaceId: number;
    boardId: number | null;
    role: InviteRole;
  }) {
    if (params.boardId) {
      const result = await this.invitesRepository.acceptBoardInvite({
        userId: params.userId,
        workspaceId: params.workspaceId,
        boardId: params.boardId,
        boardRole: this.toBoardRole(params.role),
      });
      if (result.alreadyMember) {
        throw new ConflictException('User is already a board member');
      }
      return;
    }

    const existing = await this.invitesRepository.findWorkspaceMember(
      params.workspaceId,
      params.userId,
    );
    if (existing) {
      throw new ConflictException('User is already a workspace member');
    }
    await this.invitesRepository.addWorkspaceMember(
      params.userId,
      params.workspaceId,
      this.toWorkspaceRole(params.role),
    );
  }

  private toWorkspaceRole(role: InviteRole) {
    return role === 'admin' ? WorkspaceRole.Admin : WorkspaceRole.Member;
  }

  private toBoardRole(role: InviteRole) {
    return role === 'admin' ? BoardRole.Admin : BoardRole.Member;
  }

  private createToken() {
    return randomBytes(32).toString('hex');
  }

  private expiresAt() {
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }

  private toInviteCreated(token: string) {
    return {
      token,
      acceptPath: `/invites/${token}/accept`,
    };
  }
}
