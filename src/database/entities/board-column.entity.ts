import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Board } from './board.entity';
import { Card } from './card.entity';

@Entity('columns')
export class BoardColumn {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'board_id', type: 'int' })
  boardId!: number;

  @ManyToOne(() => Board, (board) => board.columns, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'board_id' })
  board!: Board;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'int' })
  position! : number;

  @OneToMany(() => Card, (card) => card.column)
  cards!: Card[];
}
