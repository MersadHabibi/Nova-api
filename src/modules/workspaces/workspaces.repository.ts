import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { WorkspaceRole } from '../../common/enums/workspace-role.enum';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import { returningOne } from '../../database/returning';
import {
  users,
  workspaceMembers,
  workspaces,
  type Workspace,
  type WorkspaceMember,
} from '../../database/schema';

@Injectable()
export class WorkspacesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async createWithOwner(userId: number, title: string) {
    return this.db.transaction(async (tx) => {
      const workspace = returningOne(
        await tx.insert(workspaces).values({ title }).returning(),
      );
      await tx.insert(workspaceMembers).values({
        userId,
        workspaceId: workspace.id,
        role: WorkspaceRole.Owner,
      });
      return workspace;
    });
  }

  async findById(id: number) {
    return (
      (await this.db.query.workspaces.findFirst({
        where: eq(workspaces.id, id),
      })) ?? null
    );
  }

  async findForUser(userId: number) {
    const memberships = await this.db.query.workspaceMembers.findMany({
      where: eq(workspaceMembers.userId, userId),
      with: { workspace: true },
    });
    return memberships.map((membership) => membership.workspace);
  }

  async save(workspace: Workspace) {
    return returningOne(
      await this.db
        .update(workspaces)
        .set({ title: workspace.title })
        .where(eq(workspaces.id, workspace.id))
        .returning(),
    );
  }

  async delete(id: number) {
    await this.db.delete(workspaces).where(eq(workspaces.id, id));
  }

  async findMembers(workspaceId: number) {
    return this.db.query.workspaceMembers.findMany({
      where: eq(workspaceMembers.workspaceId, workspaceId),
      with: { user: true },
    });
  }

  async findMemberByUserId(workspaceId: number, userId: number) {
    return (
      (await this.db.query.workspaceMembers.findFirst({
        where: and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId),
        ),
        with: { user: true },
      })) ?? null
    );
  }

  async saveMember(member: WorkspaceMember) {
    return returningOne(
      await this.db
        .update(workspaceMembers)
        .set({ role: member.role })
        .where(eq(workspaceMembers.id, member.id))
        .returning(),
    );
  }

  async deleteMember(id: number) {
    await this.db.delete(workspaceMembers).where(eq(workspaceMembers.id, id));
  }

  async findUserByEmail(email: string) {
    return (
      (await this.db.query.users.findFirst({
        where: eq(users.email, email.toLowerCase()),
      })) ?? null
    );
  }
}
