import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import dayjs from 'dayjs';
import {
  BackupFormat,
  BackupStatus,
  RestoreTestStatus,
} from '@backup-manager/shared';
import type {
  BackupResponse,
  DatabaseResponse,
} from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import { FailureAlerts } from '../failure-alerts';
import type { FailureAlert } from '../failure-alerts.types';

const at = '2027-01-01T03:00:00.000Z';
const failure = (id: string, databaseId = 'shop'): BackupResponse => ({
  id,
  databaseId,
  createdAt: at,
  updatedAt: at,
  format: BackupFormat.Sql,
  status: BackupStatus.Failed,
  location: null,
  sizeBytes: null,
  durationMs: null,
  error: 'Disk full',
  restoreTest: null,
  restoreTestNote: null,
});

describe('FailureAlerts', () => {
  const daemon = {
    listFailedBackups: jest.fn<DaemonClient['listFailedBackups']>(),
    listDatabases: jest.fn<DaemonClient['listDatabases']>(),
  };
  const show = jest.fn<(alert: FailureAlert) => void>();
  let folder: string;

  const openApp = () =>
    new FailureAlerts(
      daemon as unknown as DaemonClient,
      join(folder, 'alerts.json'),
      show,
    );

  beforeEach(async () => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockReturnValue(undefined);
    folder = await mkdtemp(join(tmpdir(), 'alerts-'));
    daemon.listFailedBackups.mockResolvedValue([]);
    daemon.listDatabases.mockResolvedValue([
      { id: 'shop', name: 'Shop' },
      { id: 'blog', name: 'Blog' },
    ] as DatabaseResponse[]);
  });

  afterEach(() => rm(folder, { recursive: true }));

  it('asks only for what fails from its first start on', async () => {
    await openApp().check();
    const [[query]] = daemon.listFailedBackups.mock.calls;
    expect(dayjs().diff(query?.since, 'second')).toBe(0);
    expect(show).not.toHaveBeenCalled();
  });

  it('reports each failure once, even when asked twice at once', async () => {
    const alerts = openApp();
    daemon.listFailedBackups.mockResolvedValue([failure('1')]);
    await Promise.all([alerts.check(), alerts.check()]);
    // In the same second.
    daemon.listFailedBackups.mockResolvedValue([
      { ...failure('2'), format: BackupFormat.Compressed },
      failure('1'),
    ]);
    await alerts.check();
    expect(show.mock.calls).toEqual([
      [{ title: 'Backup of Shop failed', body: 'SQL: Disk full' }],
      [{ title: 'Backup of Shop failed', body: 'BAK: Disk full' }],
    ]);
  });

  it('reports a backup that does not restore', async () => {
    daemon.listFailedBackups.mockResolvedValue([
      {
        ...failure('1'),
        status: BackupStatus.Done,
        error: null,
        restoreTest: RestoreTestStatus.Failed,
        restoreTestNote: 'Broken',
      },
    ]);
    await openApp().check();
    expect(show).toHaveBeenCalledWith({
      title: 'Backup of Shop does not restore',
      body: 'SQL: it does not restore: Broken',
    });
  });

  it('says it of several at once', async () => {
    const broken = {
      status: BackupStatus.Done,
      restoreTest: RestoreTestStatus.Failed,
      restoreTestNote: 'Broken',
    };
    daemon.listFailedBackups.mockResolvedValue([
      { ...failure('1'), ...broken },
      { ...failure('2'), ...broken },
    ]);
    await openApp().check();
    expect(show).toHaveBeenCalledWith({
      title: '2 backups of Shop do not restore',
      body: 'Last one, SQL: it does not restore: Broken',
    });
  });

  it('reports what failed while the app was closed, by database', async () => {
    daemon.listFailedBackups.mockResolvedValue([failure('1')]);
    await openApp().check();
    show.mockReset();
    daemon.listFailedBackups.mockResolvedValue([
      { ...failure('3'), error: 'No login' },
      failure('2'),
      failure('4', 'blog'),
      failure('1'),
    ]);
    await openApp().check();
    expect(daemon.listFailedBackups).toHaveBeenLastCalledWith({ since: at });
    expect(show.mock.calls).toEqual([
      [
        {
          title: '2 backups of Shop failed',
          body: 'Last one, SQL: No login',
        },
      ],
      [{ title: 'Backup of Blog failed', body: 'SQL: Disk full' }],
    ]);
  });

  it('tries again after the daemon was away', async () => {
    const alerts = openApp();
    daemon.listFailedBackups.mockRejectedValueOnce(new Error('Away'));
    await alerts.check();
    daemon.listFailedBackups.mockResolvedValue([failure('1')]);
    await alerts.check();
    expect(show).toHaveBeenCalledTimes(1);
  });
});
