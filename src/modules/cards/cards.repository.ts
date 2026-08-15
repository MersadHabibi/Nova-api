import { Inject, Injectable } from '@nestjs/common';
import { count, eq } from 'drizzle-orm';
import { moveItem, reindex } from '../../common/utils/reorder';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import { returningOne } from '../../database/returning';
import { boardColumns, cards, type Card } from '../../database/schema';

@Injectable()
export class CardsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findById(id: number) {
    return (
      (await this.db.query.cards.findFirst({
        where: eq(cards.id, id),
        with: { column: true },
      })) ?? null
    );
  }

  async findByColumn(columnId: number) {
    return this.db.query.cards.findMany({
      where: eq(cards.columnId, columnId),
    });
  }

  async countByColumn(columnId: number) {
    const [row] = await this.db
      .select({ value: count() })
      .from(cards)
      .where(eq(cards.columnId, columnId));
    return Number(row?.value ?? 0);
  }

  async findColumn(id: number) {
    return (
      (await this.db.query.boardColumns.findFirst({
        where: eq(boardColumns.id, id),
      })) ?? null
    );
  }

  async createCard(data: {
    columnId: number;
    title: string;
    description: string | null;
    position: number;
  }) {
    return returningOne(await this.db.insert(cards).values(data).returning());
  }

  async save(card: Card) {
    return returningOne(
      await this.db
        .update(cards)
        .set({
          columnId: card.columnId,
          title: card.title,
          description: card.description,
          position: card.position,
        })
        .where(eq(cards.id, card.id))
        .returning(),
    );
  }

  async saveAll(items: Card[]) {
    if (items.length === 0) {
      return items;
    }
    await this.db.transaction(async (tx) => {
      for (const card of items) {
        await tx
          .update(cards)
          .set({
            columnId: card.columnId,
            title: card.title,
            description: card.description,
            position: card.position,
          })
          .where(eq(cards.id, card.id));
      }
    });
    return items;
  }

  async delete(id: number) {
    await this.db.delete(cards).where(eq(cards.id, id));
  }

  async moveCard(params: {
    card: Card;
    fromColumnId: number;
    toColumnId: number;
    position: number;
  }) {
    return this.db.transaction(async (tx) => {
      const card =
        (await tx.query.cards.findFirst({
          where: eq(cards.id, params.card.id),
        })) ?? params.card;

      if (params.fromColumnId !== params.toColumnId) {
        const origin = await tx.query.cards.findMany({
          where: eq(cards.columnId, params.fromColumnId),
        });
        const remaining = origin.filter((item) => item.id !== card.id);
        for (const item of reindex(remaining)) {
          await tx
            .update(cards)
            .set({ position: item.position })
            .where(eq(cards.id, item.id));
        }
      }

      card.columnId = params.toColumnId;
      const destination = await tx.query.cards.findMany({
        where: eq(cards.columnId, params.toColumnId),
      });
      const without = destination.filter((item) => item.id !== card.id);
      without.push(card);
      without.forEach((item, index) => {
        item.position = index;
      });
      const placed = moveItem(without, card.id, params.position);
      for (const item of placed) {
        await tx
          .update(cards)
          .set({
            columnId: item.columnId,
            position: item.position,
          })
          .where(eq(cards.id, item.id));
      }
      return placed.find((item) => item.id === card.id) ?? card;
    });
  }
}
