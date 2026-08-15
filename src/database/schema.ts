import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';
import { BoardRole } from '../common/enums/board-role.enum';
import { InviteRole, WorkspaceRole } from '../common/enums/workspace-role.enum';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  username: varchar('username', { length: 50 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
});

export const workspaces = pgTable('workspaces', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
});

export const workspaceMembers = pgTable(
  'workspace_members',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    workspaceId: integer('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 50 }).notNull().$type<WorkspaceRole>(),
  },
  (table) => [unique().on(table.userId, table.workspaceId)],
);

export const boards = pgTable('boards', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
});

export const workspaceMemberBoards = pgTable(
  'workspace_member_boards',
  {
    id: serial('id').primaryKey(),
    workspaceMemberId: integer('workspace_member_id')
      .notNull()
      .references(() => workspaceMembers.id, { onDelete: 'cascade' }),
    boardId: integer('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 50 }).notNull().$type<BoardRole>(),
  },
  (table) => [unique().on(table.workspaceMemberId, table.boardId)],
);

export const boardColumns = pgTable('columns', {
  id: serial('id').primaryKey(),
  boardId: integer('board_id')
    .notNull()
    .references(() => boards.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  position: integer('position').notNull(),
});

export const cards = pgTable('cards', {
  id: serial('id').primaryKey(),
  columnId: integer('column_id')
    .notNull()
    .references(() => boardColumns.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  position: integer('position').notNull(),
});

export const emailInvites = pgTable('email_invites', {
  id: serial('id').primaryKey(),
  token: varchar('token', { length: 64 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull(),
  workspaceId: integer('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  boardId: integer('board_id').references(() => boards.id, {
    onDelete: 'cascade',
  }),
  role: varchar('role', { length: 50 }).notNull().$type<InviteRole>(),
  invitedByUserId: integer('invited_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', {
    withTimezone: true,
    mode: 'date',
  }).notNull(),
  acceptedAt: timestamp('accepted_at', {
    withTimezone: true,
    mode: 'date',
  }),
});

export const inviteLinks = pgTable('invite_links', {
  id: serial('id').primaryKey(),
  token: varchar('token', { length: 64 }).notNull().unique(),
  workspaceId: integer('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  boardId: integer('board_id').references(() => boards.id, {
    onDelete: 'cascade',
  }),
  role: varchar('role', { length: 50 }).notNull().$type<InviteRole>(),
  createdByUserId: integer('created_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  revokedAt: timestamp('revoked_at', {
    withTimezone: true,
    mode: 'date',
  }),
});

export const usersRelations = relations(users, ({ many }) => ({
  workspaceMembers: many(workspaceMembers),
}));

export const workspacesRelations = relations(workspaces, ({ many }) => ({
  boards: many(boards),
  members: many(workspaceMembers),
}));

export const workspaceMembersRelations = relations(
  workspaceMembers,
  ({ one, many }) => ({
    user: one(users, {
      fields: [workspaceMembers.userId],
      references: [users.id],
    }),
    workspace: one(workspaces, {
      fields: [workspaceMembers.workspaceId],
      references: [workspaces.id],
    }),
    boards: many(workspaceMemberBoards),
  }),
);

export const boardsRelations = relations(boards, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [boards.workspaceId],
    references: [workspaces.id],
  }),
  columns: many(boardColumns),
  memberBoards: many(workspaceMemberBoards),
}));

export const workspaceMemberBoardsRelations = relations(
  workspaceMemberBoards,
  ({ one }) => ({
    workspaceMember: one(workspaceMembers, {
      fields: [workspaceMemberBoards.workspaceMemberId],
      references: [workspaceMembers.id],
    }),
    board: one(boards, {
      fields: [workspaceMemberBoards.boardId],
      references: [boards.id],
    }),
  }),
);

export const boardColumnsRelations = relations(
  boardColumns,
  ({ one, many }) => ({
    board: one(boards, {
      fields: [boardColumns.boardId],
      references: [boards.id],
    }),
    cards: many(cards),
  }),
);

export const cardsRelations = relations(cards, ({ one }) => ({
  column: one(boardColumns, {
    fields: [cards.columnId],
    references: [boardColumns.id],
  }),
}));

export const emailInvitesRelations = relations(emailInvites, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [emailInvites.workspaceId],
    references: [workspaces.id],
  }),
  board: one(boards, {
    fields: [emailInvites.boardId],
    references: [boards.id],
  }),
  invitedBy: one(users, {
    fields: [emailInvites.invitedByUserId],
    references: [users.id],
  }),
}));

export const inviteLinksRelations = relations(inviteLinks, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [inviteLinks.workspaceId],
    references: [workspaces.id],
  }),
  board: one(boards, {
    fields: [inviteLinks.boardId],
    references: [boards.id],
  }),
  createdBy: one(users, {
    fields: [inviteLinks.createdByUserId],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type Board = typeof boards.$inferSelect;
export type WorkspaceMemberBoard = typeof workspaceMemberBoards.$inferSelect;
export type BoardColumn = typeof boardColumns.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type EmailInvite = typeof emailInvites.$inferSelect;
export type InviteLink = typeof inviteLinks.$inferSelect;

export type WorkspaceMemberWithUser = WorkspaceMember & { user: User };
export type WorkspaceMemberWithWorkspace = WorkspaceMember & {
  workspace: Workspace;
};
export type BoardWithColumns = Board & {
  columns: (BoardColumn & { cards: Card[] })[];
};
export type WorkspaceMemberBoardWithUser = WorkspaceMemberBoard & {
  workspaceMember: WorkspaceMember & { user: User };
};
export type CardWithColumn = Card & { column: BoardColumn };
export type EmailInviteWithTarget = EmailInvite & {
  workspace: Workspace;
  board: Board | null;
};
export type InviteLinkWithTarget = InviteLink & {
  workspace: Workspace;
  board: Board | null;
};
