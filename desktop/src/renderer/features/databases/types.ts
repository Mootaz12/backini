import type {
  ConnectionTestResponse,
  DatabaseResponse,
  HealthCheckResponse,
} from '@backup-manager/shared/api';
import type { DatabaseEngine, SslMode } from '@backup-manager/shared';

export interface DatabaseFormValues {
  name: string;
  engine: DatabaseEngine;
  host: string;
  port: string;
  databaseName: string;
  username: string;
  password: string;
  clearPassword: boolean;
  sslMode: SslMode;
}

export interface DatabaseFormProps {
  /** The database to edit; absent to add one. */
  database?: DatabaseResponse;
  onClose: () => void;
}

export interface ConnectionTestDialogProps {
  result: ConnectionTestResponse;
  onClose: () => void;
}

export interface DatabasesPageProps {
  onShowHealth: (database: DatabaseResponse) => void;
}

export interface DatabasesListProps extends DatabasesPageProps {
  databases: DatabaseResponse[];
  /** The database open in the form. */
  editedId?: string;
  /** A save is running: the form can't be replaced. */
  isSaving: boolean;
  onEdit: (database: DatabaseResponse) => void;
}

export interface DatabaseRowProps extends Omit<
  DatabasesListProps,
  'databases' | 'editedId'
> {
  database: DatabaseResponse;
  /** The last check; null before the first one, absent until loaded. */
  health?: HealthCheckResponse | null;
  isEdited: boolean;
}

export interface HealthStatusProps {
  /** The last check; null before the first one. */
  health: HealthCheckResponse | null;
}

export interface LoadErrorProps {
  message: string;
  onRetry: () => void;
}

export interface DaemonStatusProps {
  isPending: boolean;
  isReachable: boolean;
}

export interface SslModeText {
  label: string;
  /** Shown in the list. */
  summary: string;
  /** Shown under the form's choice. */
  hint: string;
}
