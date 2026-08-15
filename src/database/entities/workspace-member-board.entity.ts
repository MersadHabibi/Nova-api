import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Board } from './board.entity';
import { WorkspaceMember } from './workspace-member.entity';

@Entity('workspace_member_boards')
@Unique(['workspaceMemberId', 'boardId'])
export class WorkspaceMemberBoard {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'workspace_member_id', type: 'int' })
  workspaceMemberId!: number;

  @ManyToOne(() => WorkspaceMember, (member) => member.boards, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workspace_member_id' })
  workspaceMember!: WorkspaceMember;

  @Column({ name: 'board_id', type: 'int' })
  boardId!: number;

  @ManyToOne(() => Board, (board) => board.memberBoards, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'board_id' })
  board!: Board;

  @Column({ type: 'varchar', length: 50 })
  role!: string;
}
