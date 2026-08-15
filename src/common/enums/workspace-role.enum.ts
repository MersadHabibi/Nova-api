export enum WorkspaceRole {
  Owner = 'owner',
  Admin = 'admin',
  Member = 'member',
}

export const WORKSPACE_ROLES = Object.values(WorkspaceRole);

export const INVITABLE_WORKSPACE_ROLES = [
  WorkspaceRole.Admin,
  WorkspaceRole.Member,
] as const;

export type InviteRole = 'admin' | 'member';
