import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BoardColumn } from '../../database/entities/board-column.entity';
import { Card } from '../../database/entities/card.entity';
import { CardsController } from './cards.controller';
import { CardsRepository } from './cards.repository';
import { CardsService } from './cards.service';

@Module({
  imports: [TypeOrmModule.forFeature([Card, BoardColumn])],
  controllers: [CardsController],
  providers: [CardsService, CardsRepository],
})
export class CardsModule {}
