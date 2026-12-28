import { DatabaseEngine } from './database-engine.enum';
import type { DatabaseEngineInfo } from './database.types';

export const DEFAULT_DATABASE_ENGINE = DatabaseEngine.Postgres;

export const DATABASE_NAME_MAX_LENGTH = 255;
/** The longest path of a file on Linux. */
export const DATABASE_PATH_MAX_LENGTH = 4096;
export const DATABASE_HOST_MAX_LENGTH = 255;
export const DATABASE_PASSWORD_MAX_LENGTH = 1024;

/** The longest that an engine accepts. */
export const DATABASE_USER_MAX_LENGTH = 128;

/** Every supported engine; the API, CLI and desktop app read it. */
export const DATABASE_ENGINES: Record<DatabaseEngine, DatabaseEngineInfo> = {
  [DatabaseEngine.Postgres]: {
    label: 'PostgreSQL',
    defaultPort: 5432,
    isFile: false,
    nameMaxLength: 63,
    userMaxLength: 63,
  },
  [DatabaseEngine.Mysql]: {
    label: 'MySQL',
    defaultPort: 3306,
    isFile: false,
    nameMaxLength: 64,
    userMaxLength: 32,
  },
  [DatabaseEngine.Mariadb]: {
    label: 'MariaDB',
    defaultPort: 3306,
    isFile: false,
    nameMaxLength: 64,
    userMaxLength: DATABASE_USER_MAX_LENGTH,
  },
  [DatabaseEngine.Sqlite]: {
    label: 'SQLite',
    defaultPort: 0,
    isFile: true,
    nameMaxLength: DATABASE_PATH_MAX_LENGTH,
    userMaxLength: 0,
  },
};
