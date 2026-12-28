import type {
  BackupFormat,
  BackupOutcome,
  DatabaseEngine,
  DatabaseFilter,
  SslMode,
} from '@backini/shared';

export interface DatabaseOptions {
  name?: string;
  tag?: string;
  engine?: DatabaseEngine;
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  sslMode?: SslMode;
  backupFormat?: BackupFormat;
  testRestore?: boolean;
  backupFolder?: string;
  password?: boolean;
  clearPassword?: boolean;
}

export type RequiredConnection = Required<Pick<DatabaseOptions, 'database'>>;

export type RequiredOptions = RequiredConnection & {
  name: string;
  tag: string;
};

export interface RemoveOptions {
  removeBackups?: boolean;
}

export interface BackupsOptions extends DatabaseFilter {
  status?: BackupOutcome;
}

export interface ScheduleOptions {
  at?: string;
  except?: number[];
  cron?: string;
  pause?: boolean;
  resume?: boolean;
  remove?: boolean;
}

export interface TagOptions {
  name: string;
  color: string;
}
