import {
  BackupFormat,
  DaemonEvent,
  DATABASE_ENGINES,
  DatabaseEngine,
  type DatabaseFilter,
  DEFAULT_DATABASE_ENGINE,
  SslMode,
} from '@backini/shared';
import type { FieldOption } from '@/components';
import type { DatabaseFormValues, EngineTexts, SslModeText } from './types';

export const DATABASES_QUERY_KEY = [DaemonEvent.Databases];

/** Read again with the databases, as another daemon may answer. */
export const DEFAULT_FOLDER_QUERY_KEY = [
  ...DATABASES_QUERY_KEY,
  'default-folder',
];

export const HEALTH_QUERY_KEY = [DaemonEvent.HealthChecks];

export const PATH_HINT = 'Full path, on the computer of the daemon.';

export const SAVE_DATABASE_MUTATION_KEY = ['save-database'];

export const SSL_MODE_TEXTS: Record<SslMode, SslModeText> = {
  [SslMode.Disable]: {
    label: 'Off',
    summary: 'No SSL',
    hint: 'Never encrypted. Fine for a database on this machine.',
  },
  [SslMode.Prefer]: {
    label: 'If available',
    summary: 'SSL if available',
    hint: 'Encrypted when the server supports it.',
  },
  [SslMode.Require]: {
    label: 'Required',
    summary: 'SSL required',
    hint: 'Connects only if encrypted. Best for remote servers.',
  },
};

export const BACKUP_TOOL_QUERY_KEY = ['backup-tool'];

export const BACKUP_FORMAT_LABELS: Record<BackupFormat, string> = {
  [BackupFormat.Sql]: 'SQL (.sql)',
  [BackupFormat.Compressed]: 'Compressed (.bak)',
  [BackupFormat.Both]: 'Both',
};

const BOTH_HINT = 'One backup of each.';

const SERVER_TEST =
  'In a throwaway container of the server’s version, or the closest there is.';

export const ENGINE_TEXTS: Record<DatabaseEngine, EngineTexts> = {
  [DatabaseEngine.Postgres]: {
    database: 'Database',
    formats: {
      [BackupFormat.Sql]: 'Readable text. Restore it with psql.',
      [BackupFormat.Compressed]: 'Smaller files. Restore them with pg_restore.',
      [BackupFormat.Both]: BOTH_HINT,
    },
    testRestore: SERVER_TEST,
  },
  [DatabaseEngine.Mysql]: {
    database: 'Database',
    formats: {
      [BackupFormat.Sql]: 'Readable text. Restore it with mysql.',
      [BackupFormat.Compressed]:
        'Smaller files. Restore them with gunzip and mysql.',
      [BackupFormat.Both]: BOTH_HINT,
    },
    testRestore: SERVER_TEST,
  },
  [DatabaseEngine.Mariadb]: {
    database: 'Database',
    formats: {
      [BackupFormat.Sql]: 'Readable text. Restore it with mariadb.',
      [BackupFormat.Compressed]:
        'Smaller files. Restore them with gunzip and mariadb.',
      [BackupFormat.Both]: BOTH_HINT,
    },
    testRestore: SERVER_TEST,
  },
  [DatabaseEngine.Sqlite]: {
    database: 'File',
    formats: {
      [BackupFormat.Sql]: 'Readable text. Restore it with sqlite3.',
      [BackupFormat.Compressed]:
        'The database file itself. Restore it with gunzip.',
      [BackupFormat.Both]: BOTH_HINT,
    },
    testRestore: 'In a throwaway file, checked by SQLite.',
  },
};

export const ENGINE_OPTIONS: FieldOption<DatabaseEngine>[] = Object.values(
  DatabaseEngine,
).map((value) => ({ value, label: DATABASE_ENGINES[value].label }));

export const SSL_MODE_OPTIONS: FieldOption<SslMode>[] = Object.values(
  SslMode,
).map((value) => ({
  value,
  label: SSL_MODE_TEXTS[value].label,
  hint: SSL_MODE_TEXTS[value].hint,
}));

export const EMPTY_DATABASE_FORM: DatabaseFormValues = {
  name: '',
  tagId: '',
  engine: DEFAULT_DATABASE_ENGINE,
  host: 'localhost',
  port: String(DATABASE_ENGINES[DEFAULT_DATABASE_ENGINE].defaultPort),
  databaseName: '',
  username: '',
  password: '',
  clearPassword: false,
  sslMode: SslMode.Prefer,
  backupFormat: BackupFormat.Both,
  backupFolder: '',
  testRestore: true,
};

export const DATABASES_PAGE_SIZE = 5;

export const ALL_DATABASES: Required<DatabaseFilter> = { name: '', tag: '' };
