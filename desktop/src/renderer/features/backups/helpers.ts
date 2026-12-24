import {
  BackupOutcome,
  isBackupRunning,
  outcomeOf,
} from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';
import type { FieldOption } from '@/components';
import { OUTCOME_LABELS } from './constants';
import type { OutcomeFilter } from './types';

export const isBackingUp = (backups: BackupResponse[] = []): boolean =>
  backups.some(isBackupRunning);

/** With how many there are of each. */
export function toOutcomeOptions(
  backups: BackupResponse[],
): FieldOption<OutcomeFilter>[] {
  const outcomes = backups.map(outcomeOf);
  const options = [
    BackupOutcome.Succeeded,
    BackupOutcome.Failed,
    BackupOutcome.Running,
  ].map((value) => {
    const count = outcomes.filter((outcome) => outcome === value).length;
    return { value, label: `${OUTCOME_LABELS[value]} (${count})` };
  });
  return [{ value: '', label: `All (${backups.length})` }, ...options];
}
