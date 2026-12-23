import dayjs from 'dayjs';
import {
  DATE_TIME_FORMAT,
  HEALTH_CHECKS_PAGE_SIZE,
} from '@backup-manager/shared';
import type {
  ConnectionTestResponse,
  DatabaseResponse,
  HealthCheckResponse,
  HealthChecksPageResponse,
} from '@backup-manager/shared/api';

export function printConnectionTest(result: ConnectionTestResponse): void {
  console.log(`Connected (${result.durationMs} ms)`);
  console.log(`Server: ${result.serverVersion}`);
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
      engine: database.engine,
      host: database.host,
      port: database.port,
      database: database.databaseName,
      user: database.username,
      password: database.hasPassword ? 'yes' : 'no',
      ssl: database.sslMode,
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
