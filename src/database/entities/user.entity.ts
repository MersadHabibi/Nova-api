import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { WorkspaceMember } from './workspace-member.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  username!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @OneToMany(() => WorkspaceMember, (member) => member.user)
  workspaceMembers!: WorkspaceMember[];
}
