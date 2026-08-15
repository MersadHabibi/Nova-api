import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { WorkspaceRole } from '../../common/enums/workspace-role.enum';
import { User } from '../../database/entities/user.entity';
import { WorkspaceMember } from '../../database/entities/workspace-member.entity';
import { AccessService } from '../access/access.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { WorkspacesRepository } from './workspaces.repository';

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly accessService: AccessService,
  ) {}

  create(user: User, dto: CreateWorkspaceDto) {
    return this.workspacesRepository.createWithOwner(user.id, dto.title);
  }

  findAll(user: User) {
    return this.workspacesRepository.findForUser(user.id);
  }

  async findOne(user: User, id: number) {
    await this.accessService.requireWorkspaceMember(user.id, id);
    const workspace = await this.workspacesRepository.findById(id);
    if (!workspace) {
      throw new NotFoundException();
    }
    return workspace;
  }

  async update(user: User, id: number, dto: UpdateWorkspaceDto) {
    await this.accessService.requireWorkspaceAdmin(user.id, id);
    const workspace = await this.workspacesRepository.findById(id);
    if (!workspace) {
      throw new NotFoundException();
    }
    workspace.title = dto.title;
    return this.workspacesRepository.save(workspace);
  }

  async remove(user: User, id: number) {
    await this.accessService.requireWorkspaceOwner(user.id, id);
    await this.workspacesRepository.delete(id);
  }

  async listMembers(user: User, workspaceId: number) {
    await this.accessService.requireWorkspaceMember(user.id, workspaceId);
    const members = await this.workspacesRepository.findMembers(workspaceId);
    return members.map((member) => this.toMemberResponse(member));
  }

  async updateMemberRole(
    user: User,
    workspaceId: number,
    targetUserId: number,
    dto: UpdateMemberRoleDto,
  ) {
    await this.accessService.requireWorkspaceAdmin(user.id, workspaceId);
    const target = await this.workspacesRepository.findMemberByUserId(
      workspaceId,
      targetUserId,
    );
    if (!target) {
      throw new NotFoundException();
    }
    if (target.role === WorkspaceRole.Owner) {
      throw new ForbiddenException();
    }
    target.role = dto.role;
    await this.workspacesRepository.saveMember(target);
    return this.toMemberResponse(target);
  }

  async removeMember(user: User, workspaceId: number, targetUserId: number) {
    const actor = await this.accessService.requireWorkspaceMember(
      user.id,
      workspaceId,
    );
    const target = await this.workspacesRepository.findMemberByUserId(
      workspaceId,
      targetUserId,
    );
    if (!target) {
      throw new NotFoundException();
    }
    if (target.role === WorkspaceRole.Owner) {
      throw new ConflictException('Cannot remove the workspace owner');
    }

    const isSelf = user.id === targetUserId;
    const isAdmin = this.accessService.isWorkspaceAdmin(actor.role);
    if (!isSelf && !isAdmin) {
      throw new ForbiddenException();
    }

    await this.workspacesRepository.deleteMember(target.id);
  }

  private toMemberResponse(member: WorkspaceMember) {
    return {
      userId: member.userId,
      role: member.role,
      email: member.user.email,
      username: member.user.username,
    };
  }
}
