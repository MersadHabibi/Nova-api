import { Inject, Injectable } from '@nestjs/common';
import { count, eq } from 'drizzle-orm';
import { moveItem, reindex } from '../../common/utils/reorder';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import { returningOne } from '../../database/returning';
import { boardColumns, type BoardColumn } from '../../database/schema';

@Injectable()
export class ColumnsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findByBoard(boardId: number) {
    return this.db.query.boardColumns.findMany({
      where: eq(boardColumns.boardId, boardId),
    });
  }

  async findById(id: number) {
    return (
      (await this.db.query.boardColumns.findFirst({
        where: eq(boardColumns.id, id),
      })) ?? null
    );
  }

  async countByBoard(boardId: number) {
    const [row] = await this.db
      .select({ value: count() })
      .from(boardColumns)
      .where(eq(boardColumns.boardId, boardId));
    return Number(row?.value ?? 0);
  }

  async createColumn(boardId: number, title: string, position: number) {
    return returningOne(
      await this.db
        .insert(boardColumns)
        .values({ boardId, title, position })
        .returning(),
    );
  }

  async save(column: BoardColumn) {
    return returningOne(
      await this.db
        .update(boardColumns)
        .set({ title: column.title, position: column.position })
        .where(eq(boardColumns.id, column.id))
        .returning(),
    );
  }

  async saveAll(columns: BoardColumn[]) {
    if (columns.length === 0) {
      return columns;
    }
    await this.db.transaction(async (tx) => {
      for (const column of columns) {
        await tx
          .update(boardColumns)
          .set({ title: column.title, position: column.position })
          .where(eq(boardColumns.id, column.id));
      }
    });
    return columns;
  }

  async delete(id: number) {
    await this.db.delete(boardColumns).where(eq(boardColumns.id, id));
  }

  async reorderAndSave(columns: BoardColumn[], id: number, position: number) {
    const next = moveItem(columns, id, position);
    return this.saveAll(next);
  }

  async reindexAfterDelete(boardId: number) {
    const remaining = await this.findByBoard(boardId);
    return this.saveAll(reindex(remaining));
  }
}
