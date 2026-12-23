import { DATABASE_TIMEOUT_MS } from '@backup-manager/shared';
import type { ConnectionTarget } from '@connections/types/connection.types';

/** Nothing on the command line, which every user can read. */
export const toEnvironment = (target: ConnectionTarget): NodeJS.ProcessEnv => ({
  PATH: process.env.PATH,
  LC_ALL: 'C',
  PGHOST: target.host,
  PGPORT: String(target.port),
  PGDATABASE: target.databaseName,
  PGUSER: target.username,
  PGPASSWORD: target.password ?? '',
  // Never the password of another server.
  PGPASSFILE: '/dev/null',
  PGSSLMODE: target.sslMode,
  PGCONNECT_TIMEOUT: String(DATABASE_TIMEOUT_MS / 1000),
});
