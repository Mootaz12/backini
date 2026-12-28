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
import { BackupAlerts } from '../backup-alerts';
import type { BackupAlert } from '../backup-alerts.types';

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

describe('BackupAlerts', () => {
  const daemon = {
    listAllBackups: jest.fn<DaemonClient['listAllBackups']>(),
    listDatabases: jest.fn<DaemonClient['listDatabases']>(),
  };
  const show = jest.fn<(alert: BackupAlert) => void>();
  let folder: string;
  let daemonId: string | undefined;

  const openApp = () =>
    new BackupAlerts(
      daemon as unknown as DaemonClient,
      () => daemonId,
      join(folder, 'alerts.json'),
      show,
    );

  beforeEach(async () => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockReturnValue(undefined);
    daemonId = 'daemon';
    folder = await mkdtemp(join(tmpdir(), 'alerts-'));
    daemon.listAllBackups.mockResolvedValue([]);
    daemon.listDatabases.mockResolvedValue([
      { id: 'shop', name: 'Shop' },
      { id: 'blog', name: 'Blog' },
    ] as DatabaseResponse[]);
  });

  afterEach(() => rm(folder, { recursive: true }));

  it('asks only for what happens from its first start on', async () => {
    await openApp().check();
    const [[query]] = daemon.listAllBackups.mock.calls;
    expect(dayjs().diff(query?.since, 'second')).toBe(0);
    expect(show).not.toHaveBeenCalled();
  });

  it('asks nothing before a daemon is joined', async () => {
    daemonId = undefined;
    await openApp().check();
    expect(daemon.listAllBackups).not.toHaveBeenCalled();
  });

  it('starts afresh with another daemon', async () => {
    const alerts = openApp();
    daemon.listAllBackups.mockResolvedValue([failure('1')]);
    daemon.listDatabases.mockImplementationOnce(() => {
      daemonId = 'other';
      return Promise.resolve([{ id: 'shop', name: 'Shop' }] as never);
    });
    await alerts.check();
    expect(show).not.toHaveBeenCalled();
    daemon.listAllBackups.mockResolvedValue([]);
    await alerts.check();
    const query = daemon.listAllBackups.mock.lastCall?.[0];
    expect(dayjs().diff(query?.since, 'second')).toBe(0);
  });

  it('reports each failure once, even when asked twice at once', async () => {
    const alerts = openApp();
    daemon.listAllBackups.mockResolvedValue([failure('1')]);
    await Promise.all([alerts.check(), alerts.check()]);
    // In the same second.
    daemon.listAllBackups.mockResolvedValue([
      { ...failure('2'), format: BackupFormat.Compressed },
      failure('1'),
    ]);
    await alerts.check();
    expect(show.mock.calls).toEqual([
      [
        {
          title: 'Backup of Shop failed',
          body: 'SQL: Disk full',
          isFailure: true,
        },
      ],
      [
        {
          title: 'Backup of Shop failed',
          body: 'BAK: Disk full',
          isFailure: true,
        },
      ],
    ]);
  });

  it('reports a backup that does not restore', async () => {
    daemon.listAllBackups.mockResolvedValue([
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
      isFailure: true,
    });
  });

  it('says it of several at once', async () => {
    const broken = {
      status: BackupStatus.Done,
      restoreTest: RestoreTestStatus.Failed,
      restoreTestNote: 'Broken',
    };
    daemon.listAllBackups.mockResolvedValue([
      { ...failure('1'), ...broken },
      { ...failure('2'), ...broken },
    ]);
    await openApp().check();
    expect(show).toHaveBeenCalledWith({
      title: '2 backups of Shop do not restore',
      body: 'Last one, SQL: it does not restore: Broken',
      isFailure: true,
    });
  });

  it('reports what failed while the app was closed, by database', async () => {
    daemon.listAllBackups.mockResolvedValue([failure('1')]);
    await openApp().check();
    show.mockReset();
    daemon.listAllBackups.mockResolvedValue([
      { ...failure('3'), error: 'No login' },
      failure('2'),
      failure('4', 'blog'),
      failure('1'),
    ]);
    await openApp().check();
    expect(daemon.listAllBackups).toHaveBeenLastCalledWith({ since: at });
    expect(show.mock.calls).toEqual([
      [
        {
          title: '2 backups of Shop failed',
          body: 'Last one, SQL: No login',
          isFailure: true,
        },
      ],
      [
        {
          title: 'Backup of Blog failed',
          body: 'SQL: Disk full',
          isFailure: true,
        },
      ],
    ]);
  });

  describe('of a backup that works', () => {
    const { Compressed, Sql } = BackupFormat;
    const { Running, Done } = BackupStatus;
    const one = (
      format: BackupResponse['format'],
      status: BackupStatus,
      restoreTest: RestoreTestStatus | null = null,
      time = at,
    ): BackupResponse => ({
      ...failure(`${format} ${time}`),
      createdAt: time,
      updatedAt: time,
      error: null,
      format,
      status,
      restoreTest,
    });
    const titles = () => show.mock.calls.map(([{ title }]) => title);

    it('tells each step once, for all its formats', async () => {
      const alerts = openApp();
      const { Running: Testing, Passed, Skipped } = RestoreTestStatus;
      for (const backups of [
        [one(Compressed, Running), one(Sql, Running)],
        [one(Compressed, Done, Testing), one(Sql, Running)],
        [one(Compressed, Done, Testing), one(Sql, Done, Testing)],
        [one(Compressed, Done, Passed), one(Sql, Done, Testing)],
        [one(Compressed, Done, Passed), one(Sql, Done, Skipped)],
      ]) {
        daemon.listAllBackups.mockResolvedValue(backups);
        await alerts.check();
        await alerts.check();
      }
      const isFailure = false;
      expect(show.mock.calls).toEqual([
        [{ title: 'Backup of Shop started', body: 'BAK and SQL', isFailure }],
        [
          {
            title: 'Backup of Shop is made',
            body: 'BAK and SQL. Testing the restore…',
            isFailure,
          },
        ],
        [
          {
            title: 'Backup of Shop is done',
            body: 'BAK: Restored\nSQL: Not tested',
            isFailure,
          },
        ],
      ]);
    });

    it('tells apart the format that failed', async () => {
      daemon.listAllBackups.mockResolvedValue([
        { ...failure('1'), format: Compressed },
        one(Sql, Done),
      ]);
      await openApp().check();
      expect(show.mock.calls).toEqual([
        [
          {
            title: 'Backup of Shop failed',
            body: 'BAK: Disk full',
            isFailure: true,
          },
        ],
        [
          {
            title: 'Backup of Shop is done',
            body: 'SQL: Done',
            isFailure: false,
          },
        ],
      ]);
    });

    it('sums up those made while the app was closed', async () => {
      const [first, second, third] = [1, 2, 3].map((day) =>
        dayjs(at).add(day, 'day').toISOString(),
      );
      daemon.listAllBackups.mockResolvedValue([
        one(Sql, Running, null, third),
        one(Sql, Done, null, second),
        one(Sql, Done, null, first),
      ]);
      await openApp().check();
      expect(titles()).toEqual([
        '2 backups of Shop are done',
        'Backup of Shop started',
      ]);
    });

    it('looks again from the oldest one still running', async () => {
      const later = dayjs(at).add(1, 'hour').toISOString();
      daemon.listAllBackups.mockResolvedValue([
        one(Sql, Done, null, later),
        one(Sql, Running),
      ]);
      const alerts = openApp();
      await alerts.check();
      daemon.listAllBackups.mockResolvedValue([
        one(Sql, Done, null, later),
        one(Sql, Done),
      ]);
      await alerts.check();
      expect(daemon.listAllBackups).toHaveBeenLastCalledWith({ since: at });
      await alerts.check();
      expect(daemon.listAllBackups).toHaveBeenLastCalledWith({ since: later });
      expect(show).toHaveBeenCalledTimes(3);
    });
  });

  it('tries again after the daemon was away', async () => {
    const alerts = openApp();
    daemon.listAllBackups.mockRejectedValueOnce(new Error('Away'));
    await alerts.check();
    daemon.listAllBackups.mockResolvedValue([failure('1')]);
    await alerts.check();
    expect(show).toHaveBeenCalledTimes(1);
  });
});
