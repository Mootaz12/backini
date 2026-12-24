import {
  BackupFormat,
  DaemonEvent,
  DATABASE_ENGINES,
  DatabaseEngine,
  DEFAULT_DATABASE_ENGINE,
  SslMode,
} from '@backup-manager/shared';
import type { FieldOption } from '@/components';
import type { DatabaseFormValues, SslModeText } from './types';

export const DATABASES_QUERY_KEY = [DaemonEvent.Databases];

export const HEALTH_QUERY_KEY = [DaemonEvent.HealthChecks];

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

export const BACKUP_FORMAT_OPTIONS: FieldOption<BackupFormat>[] = [
  {
    value: BackupFormat.Sql,
    label: 'SQL (.sql)',
    hint: 'Readable text. Restore it with psql.',
  },
  {
    value: BackupFormat.Compressed,
    label: 'Compressed (.bak)',
    hint: 'Smaller files. Restore them with pg_restore.',
  },
  {
    value: BackupFormat.Both,
    label: 'Both',
    hint: 'One backup of each. Takes the most time and room.',
  },
];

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
  backupFormat: BackupFormat.Sql,
  testRestore: true,
};
