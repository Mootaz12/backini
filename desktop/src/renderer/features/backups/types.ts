import type { BackupOutcome } from '@backini/shared';
import type { BackupResponse, DatabaseResponse } from '@backini/shared/api';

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
