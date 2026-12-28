import dayjs from 'dayjs';
import {
  BackupFormat,
  DATABASE_ENGINES,
  type DatabaseEngine,
  TIME_FORMAT,
} from '@backini/shared';
import type {
  CreateDatabaseInput,
  DatabaseResponse,
  HealthCheckResponse,
  TagResponse,
} from '@backini/shared/api';
import type { FieldOption } from '@/components';
import {
  BACKUP_FORMAT_LABELS,
  EMPTY_DATABASE_FORM,
  ENGINE_TEXTS,
} from './constants';
import type { DatabaseFilter } from '@backini/shared';
import type { DatabaseFormValues } from './types';

/** Without its tag once the last database with it is gone. */
export const usableFilter = (
  databases: DatabaseResponse[] = [],
  filter: Required<DatabaseFilter>,
): Required<DatabaseFilter> =>
  databases.some(({ tag }) => tag.name === filter.tag)
    ? filter
    : { ...filter, tag: '' };

/** The ones in use, by name. */
export const toTagOptions = (
  databases: DatabaseResponse[],
): FieldOption<string>[] => {
  const names = new Set(databases.map(({ tag }) => tag.name));
  return [
    { value: '', label: 'All' },
    ...[...names].sort().map((name) => ({ value: name, label: name })),
  ];
};

export const isFile = (engine: DatabaseEngine): boolean =>
  DATABASE_ENGINES[engine].isFile;

export const toFormValues = (
  database?: DatabaseResponse,
): DatabaseFormValues =>
  database
    ? {
        name: database.name,
        tagId: database.tag.id,
        engine: database.engine,
        // A file has none, but may be changed to a server.
        host: database.host || EMPTY_DATABASE_FORM.host,
        port: String(database.port),
        databaseName: database.databaseName,
        username: database.username,
        password: '',
        clearPassword: false,
        sslMode: isFile(database.engine)
          ? EMPTY_DATABASE_FORM.sslMode
          : database.sslMode,
        backupFormat: database.backupFormat,
        backupFolder: database.backupFolder ?? '',
        testRestore: database.testRestore,
      }
    : EMPTY_DATABASE_FORM;

/** An empty password is left out, so editing keeps the stored one. */
export function toRequest({
  host,
  port,
  username,
  password,
  clearPassword,
  sslMode,
  ...fields
}: DatabaseFormValues): CreateDatabaseInput {
  if (isFile(fields.engine)) return fields;
  return {
    ...fields,
    host,
    port: Number(port),
    username,
    password: clearPassword ? null : password || undefined,
    sslMode,
  };
}

/** The chosen tag while it exists, else the database's or the first. */
export const toTagId = (
  chosen: string,
  current?: string,
  tags?: TagResponse[],
): string => {
  if (!tags) return chosen;
  const ids = tags.map(({ id }) => id);
  return [chosen, current].find((id) => id && ids.includes(id)) ?? ids[0] ?? '';
};

export const foldersOf = (locations: string[]): string => {
  const folders = locations.map((path) => path.slice(0, path.lastIndexOf('/')));
  return [...new Set(folders)].join(', ');
};

export const connectionOf = (database: DatabaseResponse): string =>
  isFile(database.engine)
    ? database.databaseName
    : `${database.username}@${database.host}:${database.port}/${database.databaseName}`;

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
    values.databaseName &&
    (isFile(values.engine) ||
      (values.host.trim() && values.port && values.username)),
  );

export const toFormatOptions = (
  engine: DatabaseEngine,
): FieldOption<BackupFormat>[] =>
  Object.values(BackupFormat).map((value) => ({
    value,
    label: BACKUP_FORMAT_LABELS[value],
    hint: ENGINE_TEXTS[engine].formats[value],
  }));

/** Switches engine; the port follows unless it was changed by hand. */
export function withEngine(
  values: DatabaseFormValues,
  engine: DatabaseEngine,
  initial: DatabaseFormValues,
): DatabaseFormValues {
  const usualPort = String(DATABASE_ENGINES[values.engine].defaultPort);
  const port =
    values.port === usualPort
      ? String(DATABASE_ENGINES[engine].defaultPort)
      : values.port;
  // A path is not a name.
  const { databaseName } =
    [values, initial].find((one) => isFile(one.engine) === isFile(engine)) ??
    EMPTY_DATABASE_FORM;
  return { ...values, engine, port, databaseName };
}
