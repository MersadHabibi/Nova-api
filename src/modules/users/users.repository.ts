import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { users } from '../../database/schema/users.schema';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll() {
    return this.database.db.select().from(users);
  }

  async create(dto: CreateUserDto) {
    return this.database.db.insert(users).values(dto).returning();
  }
}
