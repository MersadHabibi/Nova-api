import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async findById(id: number) {
    return this.users.findOne({ where: { id } });
  }

  async findByEmail(email: string) {
    return this.users.findOne({ where: { email: email.toLowerCase() } });
  }

  async findByUsername(username: string) {
    return this.users.findOne({ where: { username } });
  }

  async createUser(data: {
    email: string;
    username: string;
    passwordHash: string;
  }) {
    const user = this.users.create(data);
    return this.users.save(user);
  }
}
