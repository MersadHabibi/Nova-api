import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Board } from '../../database/entities/board.entity';
import { User } from '../../database/entities/user.entity';
import { WorkspaceMemberBoard } from '../../database/entities/workspace-member-board.entity';
import { AccessService } from '../access/access.service';
import { AddBoardMemberDto } from './dto/add-board-member.dto';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { UpdateBoardMemberRoleDto } from './dto/update-board-member-role.dto';
import { BoardsRepository } from './boards.repository';

@Injectable()
export class BoardsService {
  constructor(
    private readonly boardsRepository: BoardsRepository,
    private readonly accessService: AccessService,
  ) {}

  async create(user: User, workspaceId: number, dto: CreateBoardDto) {
    const membership = await this.accessService.requireWorkspaceMember(
      user.id,
      workspaceId,
    );
    return this.boardsRepository.createWithAdmin(
      workspaceId,
      dto.title,
      membership.id,
    );
  }

  async findAll(user: User, workspaceId: number) {
    const membership = await this.accessService.requireWorkspaceMember(
      user.id,
      workspaceId,
    );
    const boards = await this.boardsRepository.findByWorkspace(workspaceId);
    if (this.accessService.isWorkspaceAdmin(membership.role)) {
      return boards.map((board) => this.toBoardSummary(board));
    }
    const allowedIds = new Set(
      await this.boardsRepository.findAccessibleBoardIds(membership.id),
    );
    return boards
      .filter((board) => allowedIds.has(board.id))
      .map((board) => this.toBoardSummary(board));
  }

  async findOne(user: User, id: number) {
    await this.accessService.requireBoardView(user.id, id);
    const board = await this.boardsRepository.findDetail(id);
    if (!board) {
      throw new NotFoundException();
    }
    return this.toBoardDetail(board);
  }

  async update(user: User, id: number, dto: UpdateBoardDto) {
    const access = await this.accessService.requireBoardManage(user.id, id);
    access.board.title = dto.title;
    return this.toBoardSummary(await this.boardsRepository.save(access.board));
  }

  async remove(user: User, id: number) {
    await this.accessService.requireBoardManage(user.id, id);
    await this.boardsRepository.delete(id);
  }

  async listMembers(user: User, boardId: number) {
    await this.accessService.requireBoardView(user.id, boardId);
    const members = await this.boardsRepository.findMembers(boardId);
    return members.map((member) => this.toBoardMemberResponse(member));
  }

  async addMember(user: User, boardId: number, dto: AddBoardMemberDto) {
    const access = await this.accessService.requireBoardManage(user.id, boardId);
    const targetUser = await this.boardsRepository.findUserByEmail(dto.email);
    if (!targetUser) {
      throw new NotFoundException();
    }
    const workspaceMember = await this.boardsRepository.findWorkspaceMember(
      access.board.workspaceId,
      targetUser.id,
    );
    if (!workspaceMember) {
      throw new BadRequestException('User is not a workspace member');
    }
    const existing = await this.boardsRepository.findMember(
      boardId,
      workspaceMember.id,
    );
    if (existing) {
      throw new ConflictException('User is already a board member');
    }
    const member = await this.boardsRepository.addMember(
      workspaceMember.id,
      boardId,
      dto.role,
    );
    member.workspaceMember = workspaceMember;
    member.workspaceMember.user = targetUser;
    return this.toBoardMemberResponse(member);
  }

  async updateMemberRole(
    user: User,
    boardId: number,
    targetUserId: number,
    dto: UpdateBoardMemberRoleDto,
  ) {
    const access = await this.accessService.requireBoardManage(user.id, boardId);
    const workspaceMember = await this.boardsRepository.findWorkspaceMember(
      access.board.workspaceId,
      targetUserId,
    );
    if (!workspaceMember) {
      throw new NotFoundException();
    }
    const member = await this.boardsRepository.findMember(
      boardId,
      workspaceMember.id,
    );
    if (!member) {
      throw new NotFoundException();
    }
    member.role = dto.role;
    await this.boardsRepository.saveMember(member);
    return this.toBoardMemberResponse(member);
  }

  async removeMember(user: User, boardId: number, targetUserId: number) {
    const access = await this.accessService.requireBoardView(user.id, boardId);
    const workspaceMember = await this.boardsRepository.findWorkspaceMember(
      access.board.workspaceId,
      targetUserId,
    );
    if (!workspaceMember) {
      throw new NotFoundException();
    }
    const member = await this.boardsRepository.findMember(
      boardId,
      workspaceMember.id,
    );
    if (!member) {
      throw new NotFoundException();
    }

    const isSelf = user.id === targetUserId;
    if (!isSelf && !access.canManageBoard) {
      throw new ForbiddenException();
    }

    await this.boardsRepository.deleteMember(member.id);
  }

  private toBoardSummary(board: Board) {
    return {
      id: board.id,
      workspaceId: board.workspaceId,
      title: board.title,
    };
  }

  private toBoardDetail(board: Board) {
    const columns = [...(board.columns ?? [])].sort(
      (a, b) => a.position - b.position,
    );
    return {
      id: board.id,
      workspaceId: board.workspaceId,
      title: board.title,
      columns: columns.map((column) => ({
        id: column.id,
        title: column.title,
        position: column.position,
        cards: [...(column.cards ?? [])]
          .sort((a, b) => a.position - b.position)
          .map((card) => ({
            id: card.id,
            title: card.title,
            description: card.description,
            position: card.position,
          })),
      })),
    };
  }

  private toBoardMemberResponse(member: WorkspaceMemberBoard) {
    return {
      userId: member.workspaceMember.userId,
      role: member.role,
      email: member.workspaceMember.user.email,
      username: member.workspaceMember.user.username,
    };
  }
}
