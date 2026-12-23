import type {
  BackupResponse,
  DatabaseResponse,
} from '@backup-manager/shared/api';

export interface BackupsPageProps {
  database: DatabaseResponse;
  onBack: () => void;
}

export interface BackupsTableProps {
  backups: BackupResponse[];
}
