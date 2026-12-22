import 'dotenv/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

/** Used by the TypeORM CLI (pnpm migration:*) and by AppModule. */
export const AppDataSource = new DataSource({
  type: 'better-sqlite3',
  database: process.env.DB_PATH ?? 'backup-manager.sqlite',
  logging: process.env.DB_LOGGING === 'true',
  entities: [join(__dirname, '..', 'modules', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, '..', 'database', 'migrations', '*.{ts,js}')],
  namingStrategy: new SnakeNamingStrategy(),
});
