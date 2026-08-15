import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { WorkspaceRole } from '../../common/enums/workspace-role.enum';
import { User } from '../../database/entities/user.entity';
import { WorkspaceMember } from '../../database/entities/workspace-member.entity';
import { Workspace } from '../../database/entities/workspace.entity';

@Injectable()
export class WorkspacesRepository {
  constructor(
    @InjectRepository(Workspace)
    private readonly workspaces: Repository<Workspace>,
    @InjectRepository(WorkspaceMember)
    private readonly members: Repository<WorkspaceMember>,
    private readonly dataSource: DataSource,
  ) {}

  async createWithOwner(userId: number, title: string) {
    return this.dataSource.transaction(async (manager) => {
      const workspace = await manager.save(
        Workspace,
        manager.create(Workspace, { title }),
      );
      await manager.save(
        WorkspaceMember,
        manager.create(WorkspaceMember, {
          userId,
          workspaceId: workspace.id,
          role: WorkspaceRole.Owner,
        }),
      );
      return workspace;
    });
  }

  async findById(id: number) {
    return this.workspaces.findOne({ where: { id } });
  }

  async findForUser(userId: number) {
    const memberships = await this.members.find({
      where: { userId },
      relations: { workspace: true },
    });
    return memberships.map((membership) => membership.workspace);
  }

  async save(workspace: Workspace) {
    return this.workspaces.save(workspace);
  }

  async delete(id: number) {
    await this.workspaces.delete(id);
  }

  async findMembers(workspaceId: number) {
    return this.members.find({
      where: { workspaceId },
      relations: { user: true },
    });
  }

  async findMemberByUserId(workspaceId: number, userId: number) {
    return this.members.findOne({
      where: { workspaceId, userId },
      relations: { user: true },
    });
  }

  async saveMember(member: WorkspaceMember) {
    return this.members.save(member);
  }

  async deleteMember(id: number) {
    await this.members.delete(id);
  }

  async findUserByEmail(email: string) {
    return this.dataSource.getRepository(User).findOne({
      where: { email: email.toLowerCase() },
    });
  }
}
