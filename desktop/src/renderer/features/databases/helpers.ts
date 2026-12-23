import dayjs from 'dayjs';
import {
  DATABASE_ENGINES,
  type DatabaseEngine,
  TIME_FORMAT,
} from '@backup-manager/shared';
import type {
  CreateDatabaseInput,
  DatabaseResponse,
  HealthCheckResponse,
  UpdateDatabaseRequest,
} from '@backup-manager/shared/api';
import { EMPTY_DATABASE_FORM } from './constants';
import type { DatabaseFormValues } from './types';

export const toFormValues = (
  database?: DatabaseResponse,
): DatabaseFormValues =>
  database
    ? {
        name: database.name,
        engine: database.engine,
        host: database.host,
        port: String(database.port),
        databaseName: database.databaseName,
        username: database.username,
        password: '',
        clearPassword: false,
        sslMode: database.sslMode,
      }
    : EMPTY_DATABASE_FORM;

/** An empty password is left out, so editing keeps the stored one. */
export const toRequest = ({
  port,
  password,
  clearPassword,
  ...fields
}: DatabaseFormValues): CreateDatabaseInput => ({
  ...fields,
  port: Number(port),
  password: clearPassword ? null : password || undefined,
});

/** Only what was edited, so a change made elsewhere isn't undone. */
export function toChanges(
  values: DatabaseFormValues,
  initial: DatabaseFormValues,
): UpdateDatabaseRequest {
  const before = toRequest(initial);
  return Object.fromEntries(
    Object.entries(toRequest(values)).filter(
      ([key, value]) => value !== before[key as keyof CreateDatabaseInput],
    ),
  );
}

export const connectionOf = (database: DatabaseResponse): string =>
  `${database.username}@${database.host}:${database.port}/${database.databaseName}`;

export function healthText(health: HealthCheckResponse | null): string {
  if (!health) return 'Not checked yet';
  const time = dayjs(health.createdAt).format(TIME_FORMAT);
  return health.isUp
    ? `Up · ${health.durationMs} ms · Checked at ${time}`
    : `Down · ${health.error} · Checked at ${time}`;
}

/** Everything a connection needs is filled in. */
export const canTest = (values: DatabaseFormValues): boolean =>
  Boolean(
    values.host.trim() && values.port && values.databaseName && values.username,
  );

/** Switches engine; the port follows unless it was changed by hand. */
export function withEngine(
  values: DatabaseFormValues,
  engine: DatabaseEngine,
): DatabaseFormValues {
  const usualPort = String(DATABASE_ENGINES[values.engine].defaultPort);
  const port =
    values.port === usualPort
      ? String(DATABASE_ENGINES[engine].defaultPort)
      : values.port;
  return { ...values, engine, port };
}
