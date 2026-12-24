import {
  BackupOutcome,
  BackupStatus,
  failureOf,
  FORMAT_LABELS,
  outcomeOf,
  RESTORE_TEST_LABELS,
} from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';
import { RunStage } from './backup-alerts.constants';
import type { BackupAlert, BackupRun } from './backup-alerts.types';

const stageOf = (backups: BackupResponse[]): RunStage => {
  if (backups.some(({ status }) => status === BackupStatus.Running)) {
    return RunStage.Started;
  }
  return backups.some((one) => outcomeOf(one) === BackupOutcome.Running)
    ? RunStage.Testing
    : RunStage.Over;
};

/** Newest first, like the backups. */
export function toRuns(backups: BackupResponse[]): BackupRun[] {
  const runs = new Map<string, BackupResponse[]>();
  for (const backup of backups) {
    const id = `${backup.databaseId} ${backup.createdAt}`;
    runs.set(id, [...(runs.get(id) ?? []), backup]);
  }
  return [...runs].map(([id, own]) => {
    const stage = stageOf(own);
    return {
      databaseId: own[0].databaseId,
      stage,
      backups: own,
      key: `${id} ${stage}`,
    };
  });
}

const formatsOf = (backups: BackupResponse[]): string =>
  backups.map(({ format }) => FORMAT_LABELS[format]).join(' and ');

export function toFailureAlert(
  name: string,
  failures: BackupResponse[],
): BackupAlert {
  const reason = failureOf(failures[0]) ?? '';
  const areMade = failures.every(({ status }) => status === BackupStatus.Done);
  return failures.length === 1
    ? {
        title: `Backup of ${name} ${areMade ? 'does not restore' : 'failed'}`,
        body: reason,
        isFailure: true,
      }
    : {
        title: `${failures.length} backups of ${name} ${areMade ? 'do not restore' : 'failed'}`,
        body: `Last one, ${reason}`,
        isFailure: true,
      };
}

/** Undefined when all it has to say are failures, told apart. */
export function toRunAlert(
  name: string,
  { stage, backups }: BackupRun,
): BackupAlert | undefined {
  const isFailure = false;
  if (stage === RunStage.Started) {
    const body = formatsOf(backups);
    return { title: `Backup of ${name} started`, body, isFailure };
  }
  if (stage === RunStage.Testing) {
    const made = backups.filter(({ status }) => status === BackupStatus.Done);
    const body = `${formatsOf(made)}. Testing the restore…`;
    return { title: `Backup of ${name} is made`, body, isFailure };
  }
  const good = backups.filter((backup) => !failureOf(backup));
  if (!good.length) return undefined;
  const body = good
    .map(({ format, restoreTest }) => {
      const result = restoreTest ? RESTORE_TEST_LABELS[restoreTest] : 'Done';
      return `${FORMAT_LABELS[format]}: ${result}`;
    })
    .join('\n');
  return { title: `Backup of ${name} is done`, body, isFailure };
}
