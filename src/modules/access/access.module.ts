import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Board } from '../../database/entities/board.entity';
import { WorkspaceMemberBoard } from '../../database/entities/workspace-member-board.entity';
import { WorkspaceMember } from '../../database/entities/workspace-member.entity';
import { AccessService } from './access.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceMember, WorkspaceMemberBoard, Board]),
  ],
  providers: [AccessService],
  exports: [AccessService],
})
export class AccessModule {}
