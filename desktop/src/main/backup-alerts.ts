import { readFile, writeFile } from 'node:fs/promises';
import dayjs from 'dayjs';
import { failureOf } from '@backup-manager/shared';
import type { BackupResponse } from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import { RunStage } from './backup-alerts.constants';
import { toFailureAlert, toRunAlert, toRuns } from './backup-alerts.helpers';
import type {
  AlertsState,
  BackupAlert,
  BackupRun,
} from './backup-alerts.types';

/** Reports each step of a backup once, also what it missed while closed. */
export class BackupAlerts {
  private state?: AlertsState;

  /** One check at a time, so that none is reported twice. */
  private lastCheck: Promise<void> = Promise.resolve();

  constructor(
    private readonly daemon: DaemonClient,
    /** Its fingerprint: another daemon starts afresh. */
    private readonly getDaemonId: () => string | undefined,
    private readonly file: string,
    private readonly show: (alert: BackupAlert) => void,
  ) {}

  /** Never throws: a daemon that is away is asked again once back. */
  check(): Promise<void> {
    this.lastCheck = this.lastCheck
      .then(() => this.report())
      .catch((error: unknown) => console.error('Backups not checked', error));
    return this.lastCheck;
  }

  private async report(): Promise<void> {
    const daemonId = this.getDaemonId();
    if (!daemonId) return;
    if (this.state?.daemonId !== daemonId) {
      this.state = await this.load(daemonId);
    }
    const { since, reported } = this.state;
    const backups = await this.daemon.listAllBackups({ since });
    if (!backups.length) return;
    const runs = toRuns(backups);
    const failed = backups.filter(failureOf);
    const newRuns = runs.filter(({ key }) => !reported.includes(key));
    const newFailed = failed.filter(({ id }) => !reported.includes(id));
    if (!newRuns.length && !newFailed.length) return;
    const databases = await this.daemon.listDatabases();
    // These may be of the former daemon; the new one is checked next.
    if (this.getDaemonId() !== daemonId) return;
    for (const { id, name } of databases) {
      const isOwn = ({ databaseId }: { databaseId: string }) =>
        databaseId === id;
      this.showNews(name, newRuns.filter(isOwn), newFailed.filter(isOwn));
    }
    await this.save({
      daemonId,
      since: this.toSince(runs),
      reported: [...runs.map(({ key }) => key), ...failed.map(({ id }) => id)],
    });
  }

  private showNews(
    name: string,
    runs: BackupRun[],
    failed: BackupResponse[],
  ): void {
    if (failed.length) this.show(toFailureAlert(name, failed));
    const alertsOf = (isOver: boolean) =>
      runs
        .filter(({ stage }) => (stage === RunStage.Over) === isOver)
        .flatMap((run) => toRunAlert(name, run) ?? []);
    const over = alertsOf(true);
    if (over.length > 1) {
      const title = `${over.length} backups of ${name} are done`;
      this.show({ ...over[0], title, body: `Last one:\n${over[0].body}` });
    } else if (over.length) this.show(over[0]);
    for (const alert of alertsOf(false)) this.show(alert);
  }

  /** The oldest change of what still runs, or else the last change. */
  private toSince(runs: BackupRun[]): string {
    const running = runs.filter(({ stage }) => stage !== RunStage.Over);
    const changes = (running.length ? running : runs)
      .flatMap(({ backups }) => backups.map(({ updatedAt }) => updatedAt))
      .sort();
    return running.length ? changes[0] : changes.at(-1)!;
  }

  /** The first time, what happened before is old news. */
  private async load(daemonId: string): Promise<AlertsState> {
    const saved = await this.read();
    if (saved?.daemonId === daemonId) return saved;
    const state = { daemonId, since: dayjs().toISOString(), reported: [] };
    await this.save(state);
    return state;
  }

  private async read(): Promise<AlertsState | undefined> {
    try {
      return JSON.parse(await readFile(this.file, 'utf8')) as AlertsState;
    } catch {
      return undefined;
    }
  }

  private async save(state: AlertsState): Promise<void> {
    this.state = state;
    await writeFile(this.file, JSON.stringify(state));
  }
}
