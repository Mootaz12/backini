import dayjs from 'dayjs';
import {
  DATABASE_ENGINES,
  DATE_TIME_FORMAT,
  describeCron,
  describeImage,
  failureOf,
  IMAGE_STATUS_LABELS,
  FORMAT_LABELS,
  formatDuration,
  formatFingerprint,
  formatSize,
  HEALTH_CHECKS_PAGE_SIZE,
  RESTORE_TEST_LABELS,
  RestoreTestStatus,
  RUN_FORMAT,
  UNKNOWN,
} from '@backini/shared';
import type {
  BackupResponse,
  ClientResponse,
  ConnectionTestResponse,
  DatabaseResponse,
  HealthCheckResponse,
  HealthChecksPageResponse,
  ScheduleResponse,
  TagResponse,
  TestImageResponse,
} from '@backini/shared/api';
import { toPrintable } from './text.helper';

const nameOf = (databases: DatabaseResponse[], databaseId: string): string =>
  databases.find(({ id }) => id === databaseId)?.name ?? '';

export function printConnectionTest(result: ConnectionTestResponse): void {
  console.log(`Connected (${result.durationMs} ms)`);
  console.log(`Version: ${result.serverVersion}`);
  console.log('Getting its backup tool ready…');
}

export function printDatabases(databases: DatabaseResponse[]): void {
  if (!databases.length) {
    console.log('No databases.');
    return;
  }
  const rows = databases.map((database) => {
    const { isFile } = DATABASE_ENGINES[database.engine];
    const row = {
      name: database.name,
      tag: database.tag.name,
      engine: database.engine,
      host: database.host,
      port: isFile ? '' : database.port,
      database: database.databaseName,
      user: database.username,
      password: isFile ? '' : database.hasPassword ? 'yes' : 'no',
      ssl: isFile ? '' : database.sslMode,
      backups: database.backupFormat,
      restoreTest: database.testRestore ? 'yes' : 'no',
      folder: database.backupFolder ?? '',
    };
    return [database.id, row];
  });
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

/** With the databases, says which one each is of. */
export function printBackups(
  backups: BackupResponse[],
  databases?: DatabaseResponse[],
): void {
  if (!backups.length) {
    console.log('No backups.');
    return;
  }
  console.table(
    backups.map((backup) => ({
      ...(databases && {
        database: nameOf(databases, backup.databaseId),
      }),
      started: dayjs(backup.createdAt).format(DATE_TIME_FORMAT),
      format: FORMAT_LABELS[backup.format],
      status: backup.status,
      size: backup.sizeBytes === null ? '' : formatSize(backup.sizeBytes),
      time: backup.durationMs === null ? '' : formatDuration(backup.durationMs),
      restore: backup.restoreTest
        ? RESTORE_TEST_LABELS[backup.restoreTest]
        : '',
      result: backup.location ?? backup.error ?? '',
    })),
  );
  const reasons = backups
    .filter(
      ({ restoreTest }) =>
        restoreTest === RestoreTestStatus.Skipped ||
        restoreTest === RestoreTestStatus.Failed,
    )
    .map(
      ({ restoreTest, restoreTestNote }) =>
        `${RESTORE_TEST_LABELS[restoreTest!]}: ${restoreTestNote}`,
    );
  for (const reason of new Set(reasons)) console.log(toPrintable(reason));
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
    failed.map((backup) => ({
      database: nameOf(databases, backup.databaseId),
      started: dayjs(backup.createdAt).format(DATE_TIME_FORMAT),
      reason: failureOf(backup) ?? '',
    })),
  );
}

export function printImages(images: TestImageResponse[]): void {
  if (!images.length) {
    console.log('No images.');
    return;
  }
  console.table(
    images.map((image) => ({
      image: image.name,
      remove: IMAGE_STATUS_LABELS[image.status],
      size: formatSize(image.sizeBytes),
      why: describeImage(image),
    })),
  );
}

export function printClients(clients: ClientResponse[]): void {
  console.table(
    clients.map((client) => ({
      name: client.name,
      role: client.isAdmin ? 'admin' : 'normal',
      createdAt: dayjs(client.createdAt).format(DATE_TIME_FORMAT),
      createdBy: client.createdBy ?? UNKNOWN,
      lastUsed: dayjs(client.lastUsedAt).format(DATE_TIME_FORMAT),
      fingerprint: formatFingerprint(client.fingerprint),
    })),
  );
}

export function printTags(tags: TagResponse[]): void {
  if (!tags.length) {
    console.log('No tags.');
    return;
  }
  console.table(
    tags.map(({ name, color, createdAt, createdBy }) => ({
      name,
      color,
      createdAt: dayjs(createdAt).format(DATE_TIME_FORMAT),
      createdBy: createdBy ?? UNKNOWN,
    })),
  );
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
      name: nameOf(databases, databaseId),
      schedule: describeCron(cron),
      next: nextRunAt ? dayjs(nextRunAt).format(RUN_FORMAT) : 'paused',
    },
  ]);
  console.table(Object.fromEntries(rows));
}
