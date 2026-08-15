import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from '../../database/entities/user.entity';
import { AccessService } from '../access/access.service';
import { CreateColumnDto } from './dto/create-column.dto';
import { UpdateColumnDto } from './dto/update-column.dto';
import { ColumnsRepository } from './columns.repository';

@Injectable()
export class ColumnsService {
  constructor(
    private readonly columnsRepository: ColumnsRepository,
    private readonly accessService: AccessService,
  ) {}

  async create(user: User, boardId: number, dto: CreateColumnDto) {
    await this.accessService.requireBoardContent(user.id, boardId);
    const position = await this.columnsRepository.countByBoard(boardId);
    return this.toColumnResponse(
      await this.columnsRepository.createColumn(boardId, dto.title, position),
    );
  }

  async update(user: User, id: number, dto: UpdateColumnDto) {
    const column = await this.columnsRepository.findById(id);
    if (!column) {
      throw new NotFoundException();
    }
    await this.accessService.requireBoardContent(user.id, column.boardId);

    if (dto.title !== undefined) {
      column.title = dto.title;
    }

    if (dto.position !== undefined) {
      const siblings = await this.columnsRepository.findByBoard(column.boardId);
      const reordered = await this.columnsRepository.reorderAndSave(
        siblings,
        column.id,
        dto.position,
      );
      const updated = reordered.find((item) => item.id === column.id);
      return this.toColumnResponse(updated ?? column);
    }

    return this.toColumnResponse(await this.columnsRepository.save(column));
  }

  async remove(user: User, id: number) {
    const column = await this.columnsRepository.findById(id);
    if (!column) {
      throw new NotFoundException();
    }
    await this.accessService.requireBoardContent(user.id, column.boardId);
    await this.columnsRepository.delete(id);
    await this.columnsRepository.reindexAfterDelete(column.boardId);
  }

  private toColumnResponse(column: {
    id: number;
    boardId: number;
    title: string;
    position: number;
  }) {
    return {
      id: column.id,
      boardId: column.boardId,
      title: column.title,
      position: column.position,
    };
  }
}
