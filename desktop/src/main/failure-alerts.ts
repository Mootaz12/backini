import { readFile, writeFile } from 'node:fs/promises';
import dayjs from 'dayjs';
import { BackupStatus, failureOf } from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import type { AlertsState, FailureAlert } from './failure-alerts.types';

/** Reports each failed backup once, also those of while it was closed. */
export class FailureAlerts {
  private state?: AlertsState;

  /** One check at a time, so that none is reported twice. */
  private lastCheck: Promise<void> = Promise.resolve();

  constructor(
    private readonly daemon: DaemonClient,
    private readonly file: string,
    private readonly show: (alert: FailureAlert) => void,
  ) {}

  /** Never throws: a daemon that is away is asked again once back. */
  check(): Promise<void> {
    this.lastCheck = this.lastCheck
      .then(() => this.report())
      .catch((error: unknown) => console.error('Failures not checked', error));
    return this.lastCheck;
  }

  private async report(): Promise<void> {
    this.state ??= await this.load();
    const { since, reported } = this.state;
    const failed = await this.daemon.listFailedBackups({ since });
    const news = failed.filter(({ id }) => !reported.includes(id));
    if (!news.length) return;
    const databases = await this.daemon.listDatabases();
    for (const { id, name } of databases) {
      const failures = news.filter(({ databaseId }) => databaseId === id);
      if (failures.length) this.show(this.toAlert(name, failures));
    }
    const last = failed.map(({ updatedAt }) => updatedAt).sort();
    await this.save({
      since: last.at(-1)!,
      reported: failed.map(({ id }) => id),
    });
  }

  private toAlert(name: string, failures: BackupResponse[]): FailureAlert {
    const reason = failureOf(failures[0]) ?? '';
    const areMade = failures.every(
      ({ status }) => status === BackupStatus.Done,
    );
    return failures.length === 1
      ? {
          title: `Backup of ${name} ${areMade ? 'does not restore' : 'failed'}`,
          body: reason,
        }
      : {
          title: `${failures.length} backups of ${name} ${areMade ? 'do not restore' : 'failed'}`,
          body: `Last one, ${reason}`,
        };
  }

  /** The first time, what failed before is old news. */
  private async load(): Promise<AlertsState> {
    try {
      return JSON.parse(await readFile(this.file, 'utf8')) as AlertsState;
    } catch {
      const state = { since: dayjs().toISOString(), reported: [] };
      await this.save(state);
      return state;
    }
  }

  private async save(state: AlertsState): Promise<void> {
    this.state = state;
    await writeFile(this.file, JSON.stringify(state));
  }
}
