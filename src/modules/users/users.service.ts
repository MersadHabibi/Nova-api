import { Injectable } from '@nestjs/common';
import type { User } from '../../database/schema';
import { UsersRepository } from './users.repository';

export function toPublicUser(user: Pick<User, 'id' | 'email' | 'username'>) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
  };
}

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getMe(user: User) {
    return toPublicUser(user);
  }

  async findById(id: number) {
    return this.usersRepository.findById(id);
  }
}
