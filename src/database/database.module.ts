import { Global, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DRIZZLE, type DrizzleDB } from './drizzle';
import * as schema from './schema';

@Injectable()
class DrizzleConnection implements OnModuleDestroy {
  readonly db: DrizzleDB;
  private readonly pool: Pool;

  constructor(configService: ConfigService) {
    this.pool = new Pool({
      connectionString: configService.getOrThrow<string>('DATABASE_URL'),
    });
    this.db = drizzle(this.pool, { schema });
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    DrizzleConnection,
    {
      provide: DRIZZLE,
      inject: [DrizzleConnection],
      useFactory: (connection: DrizzleConnection) => connection.db,
    },
  ],
  exports: [DRIZZLE],
})
export class DatabaseModule {}
