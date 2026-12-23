import dayjs from 'dayjs';
import {
  DATE_TIME_FORMAT,
  describeCron,
  FORMAT_LABELS,
  formatDuration,
  formatSize,
  HEALTH_CHECKS_PAGE_SIZE,
  RUN_FORMAT,
} from '@backup-manager/shared';
import type {
  BackupResponse,
  ConnectionTestResponse,
  DatabaseResponse,
  HealthCheckResponse,
  HealthChecksPageResponse,
  ScheduleResponse,
  TagResponse,
} from '@backup-manager/shared/api';

export function printConnectionTest(result: ConnectionTestResponse): void {
  console.log(`Connected (${result.durationMs} ms)`);
  console.log(`Server: ${result.serverVersion}`);
  console.log('Getting its backup tool ready…');
}

export function printDatabases(databases: DatabaseResponse[]): void {
  if (!databases.length) {
    console.log('No databases.');
    return;
  }
  const rows = databases.map((database) => [
    database.id,
    {
      name: database.name,
      tag: database.tag.name,
      engine: database.engine,
      host: database.host,
      port: database.port,
      database: database.databaseName,
      user: database.username,
      password: database.hasPassword ? 'yes' : 'no',
      ssl: database.sslMode,
      backups: database.backupFormat,
    },
  ]);
  console.table(Object.fromEntries(rows));
}

const toHealthRow = (check: HealthCheckResponse) => ({
  status: check.isUp ? 'up' : 'down',
  ms: check.durationMs ?? '',
  checked: dayjs(check.createdAt).format(DATE_TIME_FORMAT),
  error: check.error ?? '',
});

export function printHealth(
  databases: DatabaseResponse[],
  checks: HealthCheckResponse[],
): void {
  if (!databases.length) {
    console.log('No databases.');
    return;
  }
  const rows = databases.map(({ id, name }) => {
    const check = checks.find(({ databaseId }) => databaseId === id);
    const health = check ? toHealthRow(check) : { status: 'not checked yet' };
    return [id, { name, ...health }];
  });
  console.table(Object.fromEntries(rows));
}

export function printHealthChecks(
  { items, total }: HealthChecksPageResponse,
  page = 1,
): void {
  const pages = Math.ceil(total / HEALTH_CHECKS_PAGE_SIZE);
  if (!items.length) {
    console.log(total ? `The last page is ${pages}.` : 'No health checks.');
    return;
  }
  console.table(items.map(toHealthRow));
  console.log(`Page ${page} of ${pages}, ${total} health checks`);
}

export function printBackups(backups: BackupResponse[]): void {
  if (!backups.length) {
    console.log('No backups.');
    return;
  }
  console.table(
    backups.map((backup) => ({
      started: dayjs(backup.createdAt).format(DATE_TIME_FORMAT),
      format: FORMAT_LABELS[backup.format],
      status: backup.status,
      size: backup.sizeBytes === null ? '' : formatSize(backup.sizeBytes),
      time: backup.durationMs === null ? '' : formatDuration(backup.durationMs),
      result: backup.location ?? backup.error ?? '',
    })),
  );
}

export function printFailures(
  databases: DatabaseResponse[],
  failed: BackupResponse[],
): void {
  if (!failed.length) {
    console.log('No failed backups.');
    return;
  }
  console.table(
    failed.map(({ databaseId, createdAt, format, error }) => ({
      database: databases.find(({ id }) => id === databaseId)?.name ?? '',
      started: dayjs(createdAt).format(DATE_TIME_FORMAT),
      format: FORMAT_LABELS[format],
      reason: error ?? '',
    })),
  );
}

export function printTags(tags: TagResponse[]): void {
  if (!tags.length) {
    console.log('No tags.');
    return;
  }
  console.table(tags.map(({ name, color }) => ({ name, color })));
}

export function printSchedules(
  schedules: ScheduleResponse[],
  databases: DatabaseResponse[],
): void {
  if (!schedules.length) {
    console.log('No schedule.');
    return;
  }
  const rows = schedules.map(({ databaseId, cron, nextRunAt }) => [
    databaseId,
    {
      name: databases.find(({ id }) => id === databaseId)?.name ?? '',
      schedule: describeCron(cron),
      next: nextRunAt ? dayjs(nextRunAt).format(RUN_FORMAT) : 'paused',
    },
  ]);
  console.table(Object.fromEntries(rows));
}
