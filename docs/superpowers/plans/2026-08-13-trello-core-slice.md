# Trello Core Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Nova Trello-like API slice: JWT auth, workspaces, boards, columns, cards with position, roles, and invites (no SMTP).

**Architecture:** NestJS modules (`controller → service → repository`) plus a shared `AccessService`. JWT access token (7 days). TypeORM entities stay the source of schema; `synchronize: false`.

**Tech Stack:** NestJS 11, TypeORM 0.3, Postgres, `@nestjs/jwt` + `passport-jwt`, `bcrypt`.

## Global Constraints

- Follow spec `docs/superpowers/specs/2026-08-13-trello-core-slice-design.md` exactly
- No unit/e2e tests (user request)
- Do not commit unless the user asks
- No SMTP, no refresh tokens, no card extras (labels/comments/checklists)
- `passwordHash` never in API responses
- Unauthenticated board/workspace access returns `404`, forbidden actions on a visible resource return `403`
- Roles: workspace `owner | admin | member`; board `admin | member`
- JWT payload `{ sub: userId }`, secret `JWT_SECRET`, expires in 7 days
- Pattern: existing `UsersController` / `UsersService` / `UsersRepository`

## File map

Create:

- `src/common/enums/workspace-role.enum.ts`
- `src/common/enums/board-role.enum.ts`
- `src/common/decorators/public.decorator.ts`
- `src/common/decorators/current-user.decorator.ts`
- `src/common/utils/reorder.ts`
- `src/database/entities/email-invite.entity.ts`
- `src/database/entities/invite-link.entity.ts`
- `src/modules/auth/auth.module.ts`
- `src/modules/auth/auth.controller.ts`
- `src/modules/auth/auth.service.ts`
- `src/modules/auth/jwt.strategy.ts`
- `src/modules/auth/jwt-auth.guard.ts`
- `src/modules/auth/dto/register.dto.ts`
- `src/modules/auth/dto/login.dto.ts`
- `src/modules/access/access.module.ts`
- `src/modules/access/access.service.ts`
- `src/modules/workspaces/workspaces.module.ts`
- `src/modules/workspaces/workspaces.controller.ts`
- `src/modules/workspaces/workspaces.service.ts`
- `src/modules/workspaces/workspaces.repository.ts`
- `src/modules/workspaces/dto/create-workspace.dto.ts`
- `src/modules/workspaces/dto/update-workspace.dto.ts`
- `src/modules/workspaces/dto/update-member-role.dto.ts`
- `src/modules/boards/boards.module.ts`
- `src/modules/boards/boards.controller.ts`
- `src/modules/boards/boards.service.ts`
- `src/modules/boards/boards.repository.ts`
- `src/modules/boards/dto/create-board.dto.ts`
- `src/modules/boards/dto/update-board.dto.ts`
- `src/modules/boards/dto/add-board-member.dto.ts`
- `src/modules/boards/dto/update-board-member-role.dto.ts`
- `src/modules/columns/columns.module.ts`
- `src/modules/columns/columns.controller.ts`
- `src/modules/columns/columns.service.ts`
- `src/modules/columns/columns.repository.ts`
- `src/modules/columns/dto/create-column.dto.ts`
- `src/modules/columns/dto/update-column.dto.ts`
- `src/modules/cards/cards.module.ts`
- `src/modules/cards/cards.controller.ts`
- `src/modules/cards/cards.service.ts`
- `src/modules/cards/cards.repository.ts`
- `src/modules/cards/dto/create-card.dto.ts`
- `src/modules/cards/dto/update-card.dto.ts`
- `src/modules/invites/invites.module.ts`
- `src/modules/invites/invites.controller.ts`
- `src/modules/invites/invites.service.ts`
- `src/modules/invites/invites.repository.ts`
- `src/modules/invites/dto/create-email-invite.dto.ts`
- `src/modules/invites/dto/create-invite-link.dto.ts`

Modify:

- `src/database/entities/*.entity.ts` — cascade, unique, position, invite relations
- `src/database/entities/index.ts` — register new entities
- `src/modules/users/*` — `GET /users/me` only
- `src/app.module.ts` — import new modules, global JWT guard
- `src/main.ts` — ValidationPipe `whitelist` + `transform`

---

### Task 1: Entities, enums, reorder helper

**Files:** entities listed above, enums, `reorder.ts`, `index.ts`

**Produces:**

- `WorkspaceRole` = `'owner' | 'admin' | 'member'`
- `BoardRole` = `'admin' | 'member'`
- `moveItem(items, id, newPosition)` reindexes `position` 0..n-1
- `EmailInvite`, `InviteLink` entities
- `BoardColumn.position`, `Card.position`
- Unique `(userId, workspaceId)` and `(workspaceMemberId, boardId)`
- `onDelete: 'CASCADE'` on child FKs

- [ ] **Step 1:** Add enums and `moveItem`

```typescript
export function moveItem<T extends { id: number; position: number }>(
  items: T[],
  id: number,
  newPosition: number,
): T[] {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const from = sorted.findIndex((item) => item.id === id);
  if (from === -1) return sorted;
  const [item] = sorted.splice(from, 1);
  const clamped = Math.max(0, Math.min(newPosition, sorted.length));
  sorted.splice(clamped, 0, item);
  sorted.forEach((row, index) => {
    row.position = index;
  });
  return sorted;
}
```

- [ ] **Step 2:** Update entities (position, unique, cascade) and add invite entities. Token column `varchar(64)` unique. Email stored lowercase. `boardId` nullable. `expiresAt` timestamptz. `acceptedAt`/`revokedAt` nullable.

- [ ] **Step 3:** Export new entities from `src/database/entities/index.ts`

---

### Task 2: Auth + Users/me

**Files:** `src/modules/auth/*`, `src/modules/users/*`, `src/app.module.ts`, `src/main.ts`

**Produces:**

- `POST /auth/register` `{ email, username, password }` → `{ accessToken, user: { id, email, username } }`
- `POST /auth/login` `{ email, password }` same shape; bad credentials `401`
- `GET /users/me` JWT required
- `@Public()` skips JWT; `@CurrentUser()` returns `User`
- Register: email lowercase, bcrypt hash, username 3–50, password min 8
- Duplicate email/username → `409`

- [ ] **Step 1:** Install `@nestjs/jwt @nestjs/passport passport passport-jwt bcrypt` and `@types/passport-jwt @types/bcrypt`

- [ ] **Step 2:** Implement JwtStrategy (`payload.sub` → user), JwtAuthGuard honoring `@Public()`, AuthService register/login, AuthController, UsersController only `me`

- [ ] **Step 3:** `APP_GUARD` = JwtAuthGuard in `AppModule`. ValidationPipe whitelist+transform in `main.ts`

---

### Task 3: AccessService

**Files:** `src/modules/access/access.service.ts`, `access.module.ts`

**Produces:**

```typescript
class AccessService {
  requireWorkspaceMember(userId: number, workspaceId: number): Promise<WorkspaceMember>;
  requireWorkspaceAdmin(userId: number, workspaceId: number): Promise<WorkspaceMember>;
  requireWorkspaceOwner(userId: number, workspaceId: number): Promise<WorkspaceMember>;
  getBoardAccess(userId: number, boardId: number): Promise<BoardAccess>;
  requireBoardView(userId: number, boardId: number): Promise<BoardAccess>;
  requireBoardManage(userId: number, boardId: number): Promise<BoardAccess>;
  requireBoardContent(userId: number, boardId: number): Promise<BoardAccess>;
}

interface BoardAccess {
  board: Board;
  workspaceMember: WorkspaceMember;
  boardMembership: WorkspaceMemberBoard | null;
  canManageBoard: boolean;
  canEditContent: boolean;
}
```

Rules: not a workspace member → `404`. Workspace member without board access → `404` on board. Visible but not allowed → `403`. `canManageBoard` = workspace owner/admin OR board admin. `canEditContent` = `canManageBoard` OR board member.

---

### Task 4: Workspaces

**Endpoints:** as spec. Create sets membership `owner`. List = memberships of current user. Patch title: owner/admin. Delete: owner. Patch member role: admin/owner, cannot set `owner`, cannot change owner. Delete member: cannot remove owner; member may remove self.

---

### Task 5: Boards

Create: any workspace member; creator gets `WorkspaceMemberBoard` role `admin`. List filtered: owner/admin see all; member sees invited boards. `GET /boards/:id` nested columns/cards ordered by position. Direct add member by email only if that user is already a workspace member (`404` user missing, `400` not in workspace).

---

### Task 6: Columns and cards

Create at end (`position = count`). Patch position uses `moveItem`. Delete column cascade-deletes cards then reindex remaining columns. Card `columnId` change only if new column is on the same board (`400` otherwise). Transaction for reorder.

---

### Task 7: Invites

Email invite 7-day expiry, one pending per `(email, workspaceId, boardId)`. Link: one active per workspace or board; new POST revokes previous. Response `{ token, acceptPath }`. `GET /invites/:token` is `@Public()`. Accept: JWT; email invite requires matching email (case-insensitive); board accept adds workspace `member` if missing without changing existing workspace role; already a member of target → `409`. Expired/revoked → `400`. Workspace invites: owner/admin. Board invites: `requireBoardManage`. Role cannot be `owner`.

---

### Task 8: Wire AppModule

Import Auth, Access, Workspaces, Boards, Columns, Cards, Invites, Users. AccessModule `@Global()` and exports `AccessService`.
