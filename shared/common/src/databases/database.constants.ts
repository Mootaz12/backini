import { DatabaseEngine } from './database-engine.enum';

export interface DatabaseEngineInfo {
  label: string;
  defaultPort: number;
}

/** Every supported engine; the API, CLI and desktop app read it. */
export const DATABASE_ENGINES: Record<DatabaseEngine, DatabaseEngineInfo> = {
  [DatabaseEngine.Postgres]: { label: 'PostgreSQL', defaultPort: 5432 },
};

export const DEFAULT_DATABASE_ENGINE = DatabaseEngine.Postgres;

export const DATABASE_NAME_MAX_LENGTH = 255;
export const DATABASE_HOST_MAX_LENGTH = 255;
export const DATABASE_PASSWORD_MAX_LENGTH = 1024;

/** PostgreSQL's limit for database and role names. */
export const POSTGRES_IDENTIFIER_MAX_LENGTH = 63;
