import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { users } from '../../database/schema/users.schema';

@Injectable()
export class UsersRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll() {
    return this.database.db.select().from(users);
  }
}
