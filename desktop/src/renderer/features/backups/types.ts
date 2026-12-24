import type { BackupOutcome } from '@backup-manager/shared';
import type {
  BackupResponse,
  DatabaseResponse,
} from '@backup-manager/shared/api';

export interface BackupsPageProps {
  database: DatabaseResponse;
  onBack: () => void;
}

export interface AllBackupsPageProps {
  onBack: () => void;
}

/** Empty for all of them. */
export type OutcomeFilter = BackupOutcome | '';

export interface BackupsTableProps {
  backups: BackupResponse[];
  /** To say which one each backup is of. */
  databases?: DatabaseResponse[];
}
