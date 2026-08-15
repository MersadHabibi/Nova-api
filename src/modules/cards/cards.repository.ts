import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { moveItem, reindex } from '../../common/utils/reorder';
import { BoardColumn } from '../../database/entities/board-column.entity';
import { Card } from '../../database/entities/card.entity';

@Injectable()
export class CardsRepository {
  constructor(
    @InjectRepository(Card)
    private readonly cards: Repository<Card>,
    @InjectRepository(BoardColumn)
    private readonly columns: Repository<BoardColumn>,
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: number) {
    return this.cards.findOne({ where: { id }, relations: { column: true } });
  }

  async findByColumn(columnId: number) {
    return this.cards.find({ where: { columnId } });
  }

  async countByColumn(columnId: number) {
    return this.cards.count({ where: { columnId } });
  }

  async findColumn(id: number) {
    return this.columns.findOne({ where: { id } });
  }

  async createCard(data: {
    columnId: number;
    title: string;
    description: string | null;
    position: number;
  }) {
    const card = this.cards.create(data);
    return this.cards.save(card);
  }

  async save(card: Card) {
    return this.cards.save(card);
  }

  async saveAll(cards: Card[]) {
    return this.cards.save(cards);
  }

  async delete(id: number) {
    await this.cards.delete(id);
  }

  async moveCard(params: {
    card: Card;
    fromColumnId: number;
    toColumnId: number;
    position: number;
  }) {
    return this.dataSource.transaction(async (manager) => {
      const cardRepo = manager.getRepository(Card);
      const card = await cardRepo.findOneByOrFail({ id: params.card.id });

      if (params.fromColumnId !== params.toColumnId) {
        const origin = await cardRepo.find({
          where: { columnId: params.fromColumnId },
        });
        const remaining = origin.filter((item) => item.id !== card.id);
        await cardRepo.save(reindex(remaining));
      }

      card.columnId = params.toColumnId;
      const destination = await cardRepo.find({
        where: { columnId: params.toColumnId },
      });
      const without = destination.filter((item) => item.id !== card.id);
      without.push(card);
      without.forEach((item, index) => {
        item.position = index;
      });
      const placed = moveItem(without, card.id, params.position);
      await cardRepo.save(placed);
      return placed.find((item) => item.id === card.id) ?? card;
    });
  }
}
