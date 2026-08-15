import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { moveItem, reindex } from '../../common/utils/reorder';
import { BoardColumn } from '../../database/entities/board-column.entity';

@Injectable()
export class ColumnsRepository {
  constructor(
    @InjectRepository(BoardColumn)
    private readonly columns: Repository<BoardColumn>,
    private readonly dataSource: DataSource,
  ) {}

  async findByBoard(boardId: number) {
    return this.columns.find({ where: { boardId } });
  }

  async findById(id: number) {
    return this.columns.findOne({ where: { id } });
  }

  async countByBoard(boardId: number) {
    return this.columns.count({ where: { boardId } });
  }

  async createColumn(boardId: number, title: string, position: number) {
    const column = this.columns.create({ boardId, title, position });
    return this.columns.save(column);
  }

  async save(column: BoardColumn) {
    return this.columns.save(column);
  }

  async saveAll(columns: BoardColumn[]) {
    return this.columns.save(columns);
  }

  async delete(id: number) {
    await this.columns.delete(id);
  }

  async reorderAndSave(columns: BoardColumn[], id: number, position: number) {
    const next = moveItem(columns, id, position);
    return this.columns.save(next);
  }

  async reindexAfterDelete(boardId: number) {
    const remaining = await this.findByBoard(boardId);
    return this.columns.save(reindex(remaining));
  }

  getDataSource() {
    return this.dataSource;
  }
}
