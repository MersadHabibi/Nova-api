import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BoardColumn } from './board-column.entity';
import { Workspace } from './workspace.entity';
import { WorkspaceMemberBoard } from './workspace-member-board.entity';

@Entity('boards')
export class Board {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'workspace_id', type: 'int' })
  workspaceId!: number;

  @ManyToOne(() => Workspace, (workspace) => workspace.boards, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workspace_id' })
  workspace!: Workspace;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @OneToMany(() => BoardColumn, (column) => column.board)
  columns!: BoardColumn[];

  @OneToMany(() => WorkspaceMemberBoard, (memberBoard) => memberBoard.board)
  memberBoards!: WorkspaceMemberBoard[];
}
