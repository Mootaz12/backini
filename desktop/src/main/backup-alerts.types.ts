import type { BackupResponse } from '@backup-manager/shared/api';
import type { RunStage } from './backup-alerts.constants';

/** What the user was already told, kept between runs of the app. */
export interface AlertsState {
  /** The fingerprint of the daemon it is about. */
  daemonId: string;
  /** No backup changed before then needs another look. */
  since: string;
  /** The keys of the news told since then. */
  reported: string[];
}

/** The backups of a database started together, one per format. */
export interface BackupRun {
  databaseId: string;
  stage: RunStage;
  backups: BackupResponse[];
  /** Another once it reaches the next stage. */
  key: string;
}

export interface BackupAlert {
  title: string;
  body: string;
  isFailure: boolean;
}
