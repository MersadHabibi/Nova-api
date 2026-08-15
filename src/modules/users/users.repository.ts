import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../../database/drizzle';
import { returningOne } from '../../database/returning';
import { users } from '../../database/schema';

@Injectable()
export class UsersRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findById(id: number) {
    return (
      (await this.db.query.users.findFirst({
        where: eq(users.id, id),
      })) ?? null
    );
  }

  async findByEmail(email: string) {
    return (
      (await this.db.query.users.findFirst({
        where: eq(users.email, email.toLowerCase()),
      })) ?? null
    );
  }

  async findByUsername(username: string) {
    return (
      (await this.db.query.users.findFirst({
        where: eq(users.username, username),
      })) ?? null
    );
  }

  async createUser(data: {
    email: string;
    username: string;
    passwordHash: string;
  }) {
    return returningOne(await this.db.insert(users).values(data).returning());
  }
}
