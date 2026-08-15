import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { User } from '../../database/entities/user.entity';
import { AccessService } from '../access/access.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { CardsRepository } from './cards.repository';

@Injectable()
export class CardsService {
  constructor(
    private readonly cardsRepository: CardsRepository,
    private readonly accessService: AccessService,
  ) {}

  async create(user: User, columnId: number, dto: CreateCardDto) {
    const column = await this.cardsRepository.findColumn(columnId);
    if (!column) {
      throw new NotFoundException();
    }
    await this.accessService.requireBoardContent(user.id, column.boardId);
    const position = await this.cardsRepository.countByColumn(columnId);
    const card = await this.cardsRepository.createCard({
      columnId,
      title: dto.title,
      description: dto.description ?? null,
      position,
    });
    return this.toCardResponse(card);
  }

  async findOne(user: User, id: number) {
    const card = await this.cardsRepository.findById(id);
    if (!card) {
      throw new NotFoundException();
    }
    await this.accessService.requireBoardView(user.id, card.column.boardId);
    return this.toCardResponse(card);
  }

  async update(user: User, id: number, dto: UpdateCardDto) {
    const card = await this.cardsRepository.findById(id);
    if (!card) {
      throw new NotFoundException();
    }
    await this.accessService.requireBoardContent(user.id, card.column.boardId);

    if (dto.title !== undefined) {
      card.title = dto.title;
    }
    if (dto.description !== undefined) {
      card.description = dto.description;
    }

    const nextColumnId = dto.columnId ?? card.columnId;
    if (nextColumnId !== card.columnId) {
      const nextColumn = await this.cardsRepository.findColumn(nextColumnId);
      if (!nextColumn) {
        throw new NotFoundException();
      }
      if (nextColumn.boardId !== card.column.boardId) {
        throw new BadRequestException('Card cannot move to another board');
      }
    }

    if (dto.columnId !== undefined || dto.position !== undefined) {
      const position =
        dto.position ??
        (nextColumnId === card.columnId
          ? card.position
          : await this.cardsRepository.countByColumn(nextColumnId));
      const moved = await this.cardsRepository.moveCard({
        card,
        fromColumnId: card.columnId,
        toColumnId: nextColumnId,
        position,
      });
      if (dto.title !== undefined || dto.description !== undefined) {
        moved.title = card.title;
        moved.description = card.description;
        await this.cardsRepository.save(moved);
      }
      return this.toCardResponse(moved);
    }

    return this.toCardResponse(await this.cardsRepository.save(card));
  }

  async remove(user: User, id: number) {
    const card = await this.cardsRepository.findById(id);
    if (!card) {
      throw new NotFoundException();
    }
    await this.accessService.requireBoardContent(user.id, card.column.boardId);
    await this.cardsRepository.delete(id);
    const remaining = await this.cardsRepository.findByColumn(card.columnId);
    remaining
      .sort((a, b) => a.position - b.position)
      .forEach((item, index) => {
        item.position = index;
      });
    await this.cardsRepository.saveAll(remaining);
  }

  private toCardResponse(card: {
    id: number;
    columnId: number;
    title: string;
    description: string | null;
    position: number;
  }) {
    return {
      id: card.id,
      columnId: card.columnId,
      title: card.title,
      description: card.description,
      position: card.position,
    };
  }
}
