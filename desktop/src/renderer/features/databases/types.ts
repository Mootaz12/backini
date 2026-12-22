import type {
  ConnectionTestResponse,
  DatabaseResponse,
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

export interface DatabasesListProps {
  databases: DatabaseResponse[];
  /** The database open in the form. */
  editedId?: string;
  onEdit: (database: DatabaseResponse) => void;
  onRemoved: (id: string) => void;
}

export interface DatabaseRowProps extends Omit<
  DatabasesListProps,
  'databases' | 'editedId'
> {
  database: DatabaseResponse;
  isEdited: boolean;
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
