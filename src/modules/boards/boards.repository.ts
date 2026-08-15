import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BoardRole } from '../../common/enums/board-role.enum';
import { Board } from '../../database/entities/board.entity';
import { User } from '../../database/entities/user.entity';
import { WorkspaceMemberBoard } from '../../database/entities/workspace-member-board.entity';
import { WorkspaceMember } from '../../database/entities/workspace-member.entity';

@Injectable()
export class BoardsRepository {
  constructor(
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
    @InjectRepository(WorkspaceMemberBoard)
    private readonly memberBoards: Repository<WorkspaceMemberBoard>,
    private readonly dataSource: DataSource,
  ) {}

  async createWithAdmin(
    workspaceId: number,
    title: string,
    workspaceMemberId: number,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const board = await manager.save(
        Board,
        manager.create(Board, { workspaceId, title }),
      );
      await manager.save(
        WorkspaceMemberBoard,
        manager.create(WorkspaceMemberBoard, {
          workspaceMemberId,
          boardId: board.id,
          role: BoardRole.Admin,
        }),
      );
      return board;
    });
  }

  async findById(id: number) {
    return this.boards.findOne({ where: { id } });
  }

  async findDetail(id: number) {
    return this.boards.findOne({
      where: { id },
      relations: { columns: { cards: true } },
    });
  }

  async findByWorkspace(workspaceId: number) {
    return this.boards.find({ where: { workspaceId } });
  }

  async findAccessibleBoardIds(workspaceMemberId: number) {
    const rows = await this.memberBoards.find({
      where: { workspaceMemberId },
    });
    return rows.map((row) => row.boardId);
  }

  async save(board: Board) {
    return this.boards.save(board);
  }

  async delete(id: number) {
    await this.boards.delete(id);
  }

  async findMembers(boardId: number) {
    return this.memberBoards.find({
      where: { boardId },
      relations: { workspaceMember: { user: true } },
    });
  }

  async findMember(boardId: number, workspaceMemberId: number) {
    return this.memberBoards.findOne({
      where: { boardId, workspaceMemberId },
      relations: { workspaceMember: { user: true } },
    });
  }

  async addMember(
    workspaceMemberId: number,
    boardId: number,
    role: BoardRole,
  ) {
    const row = this.memberBoards.create({
      workspaceMemberId,
      boardId,
      role,
    });
    return this.memberBoards.save(row);
  }

  async saveMember(member: WorkspaceMemberBoard) {
    return this.memberBoards.save(member);
  }

  async deleteMember(id: number) {
    await this.memberBoards.delete(id);
  }

  async findUserByEmail(email: string) {
    return this.dataSource.getRepository(User).findOne({
      where: { email: email.toLowerCase() },
    });
  }

  async findWorkspaceMember(workspaceId: number, userId: number) {
    return this.dataSource.getRepository(WorkspaceMember).findOne({
      where: { workspaceId, userId },
    });
  }
}
