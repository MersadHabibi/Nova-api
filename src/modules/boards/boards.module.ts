import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Board } from '../../database/entities/board.entity';
import { WorkspaceMemberBoard } from '../../database/entities/workspace-member-board.entity';
import { BoardsController } from './boards.controller';
import { BoardsRepository } from './boards.repository';
import { BoardsService } from './boards.service';

@Module({
  imports: [TypeOrmModule.forFeature([Board, WorkspaceMemberBoard])],
  controllers: [BoardsController],
  providers: [BoardsService, BoardsRepository],
  exports: [BoardsRepository],
})
export class BoardsModule {}
