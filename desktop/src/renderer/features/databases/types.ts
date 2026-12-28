import type { ReactNode } from 'react';
import type {
  ConnectionTestResponse,
  DatabaseResponse,
  HealthCheckResponse,
  ScheduleResponse,
} from '@backini/shared/api';
import type {
  BackupFormat,
  DatabaseEngine,
  DatabaseFilter,
  SslMode,
} from '@backini/shared';

export interface DatabaseFormValues {
  name: string;
  /** Empty until chosen: the first tag is used. */
  tagId: string;
  engine: DatabaseEngine;
  host: string;
  port: string;
  databaseName: string;
  username: string;
  password: string;
  clearPassword: boolean;
  sslMode: SslMode;
  backupFormat: BackupFormat;
  /** Empty for the daemon's own. */
  backupFolder: string;
  testRestore: boolean;
}

export interface DatabaseFormProps {
  /** The database to edit; absent to add one. */
  database?: DatabaseResponse;
  onShowTags: () => void;
  onSaved: (saved: DatabaseResponse) => void;
  onClose: () => void;
}

export interface PathFieldProps {
  label: string;
  path: string;
  /** Shown without a path. */
  emptyText?: string;
  /** Lost if the form is closed now. */
  isUnsaved: boolean;
  required?: boolean;
  onChange: (path: string) => void;
  /** The buttons. */
  children: ReactNode;
}

export interface ConnectionTestDialogProps {
  result: ConnectionTestResponse;
  onClose: () => void;
}

export interface DatabaseActions {
  onShowHealth: (database: DatabaseResponse) => void;
  onShowBackups: (database: DatabaseResponse) => void;
}

export interface DatabasesPageProps extends DatabaseActions {
  onShowTags: () => void;
  onShowSettings: () => void;
}

export interface DatabaseFilterFieldsProps {
  databases: DatabaseResponse[];
  filter: Required<DatabaseFilter>;
  onChange: (filter: Required<DatabaseFilter>) => void;
}

export interface DatabasesListProps extends DatabaseActions {
  databases: DatabaseResponse[];
  /** The database open in the form. */
  editedId?: string;
  /** The database just added, whose page is shown. */
  addedId?: string;
  /** A save is running: the form can't be replaced. */
  isSaving: boolean;
  onEdit: (database: DatabaseResponse) => void;
  onRemove: (database: DatabaseResponse) => void;
}

export interface DatabaseRowProps extends Omit<
  DatabasesListProps,
  'databases' | 'editedId' | 'addedId'
> {
  database: DatabaseResponse;
  /** The last check; null before the first one, absent until loaded. */
  health?: HealthCheckResponse | null;
  schedule?: ScheduleResponse;
  isEdited: boolean;
}

export interface RemoveDatabaseDialogProps {
  database: DatabaseResponse;
  onClose: () => void;
}

export interface DatabaseRemoval {
  id: string;
  removeBackups: boolean;
}

export interface HealthStatusProps {
  /** The last check; null before the first one. */
  health: HealthCheckResponse | null;
}

export interface ScheduleStatusProps {
  schedule: ScheduleResponse;
}

export interface LoadErrorProps {
  message: string;
  onRetry: () => void;
  onShowSettings: () => void;
}

/** What differs in the form from one engine to another. */
export interface EngineTexts {
  database: string;
  formats: Record<BackupFormat, string>;
  testRestore: string;
}

export interface SslModeText {
  label: string;
  /** Shown in the list. */
  summary: string;
  /** Shown under the form's choice. */
  hint: string;
}
