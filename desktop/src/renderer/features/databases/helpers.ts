import { DATABASE_ENGINES, type DatabaseEngine } from '@backup-manager/shared';
import type {
  CreateDatabaseInput,
  DatabaseResponse,
} from '@backup-manager/shared/api';
import type { BridgeResult } from '../../../bridge/bridge.types';
import { EMPTY_DATABASE_FORM } from './constants';
import type { DatabaseFormValues } from './types';

/** The result's data, or its failure thrown for react-query. */
export async function unwrap<T>(result: Promise<BridgeResult<T>>): Promise<T> {
  const settled = await result;
  if (!settled.ok) throw new Error(settled.message);
  return settled.data;
}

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

export const connectionOf = (database: DatabaseResponse): string =>
  `${database.username}@${database.host}:${database.port}/${database.databaseName}`;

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
