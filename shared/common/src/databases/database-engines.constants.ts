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
