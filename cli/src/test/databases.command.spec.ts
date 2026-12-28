import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  BackupFormat,
  BackupStatus,
  DatabaseEngine,
  HealthCheckStatus,
  RestoreTestStatus,
  SslMode,
} from '@backini/shared';
import type {
  BackupResponse,
  DatabaseResponse,
  HealthCheckResponse,
  ScheduleResponse,
  TagResponse,
} from '@backini/shared/api';
import type { DaemonClient } from '@backini/shared/client';
import { databasesCommand } from '../commands/databases.command';
import { readPassword } from '../helpers/password.helper';

jest.mock('../helpers/password.helper', () => ({ readPassword: jest.fn() }));

const ID = '0b6f6c1e-3a57-4d2b-9a1e-5f0c2d7e8a91';
const OTHER_ID = '7c1d9e42-8b0a-4f63-a2c5-1e9d4b6f3a20';

const database: DatabaseResponse = {
  id: ID,
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
  name: 'Shop',
  engine: DatabaseEngine.Postgres,
  host: 'localhost',
  port: 5432,
  databaseName: 'shop',
  username: 'postgres',
  hasPassword: true,
  sslMode: SslMode.Prefer,
  tag: { id: 'tag-1', name: 'local', color: '#7a8896' },
  backupFormat: BackupFormat.Sql,
  testRestore: true,
  backupFolder: null,
};

const local: TagResponse = {
  id: 'tag-1',
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
  name: 'local',
  color: '#7a8896',
  createdBy: null,
};

const check: HealthCheckResponse = {
  id: 'check-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: ID,
  isUp: true,
  durationMs: 42,
  error: null,
};

const backup: BackupResponse = {
  id: 'backup-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: ID,
  format: BackupFormat.Sql,
  status: BackupStatus.Running,
  location: null,
  sizeBytes: null,
  durationMs: null,
  error: null,
  restoreTest: null,
  restoreTestNote: null,
};
const schedule: ScheduleResponse = {
  id: 'schedule-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: ID,
  cron: '0 3 * * 1,2,3,4,5',
  isPaused: false,
  nextRunAt: new Date(2026, 11, 24, 3).toISOString(),
};
const done: BackupResponse = {
  ...backup,
  status: BackupStatus.Done,
  location: '/backups/shop.sql',
  sizeBytes: 1536,
  durationMs: 4200,
};

const ADD =
  'add --name Shop --tag local --host db --database shop --user postgres';

describe('databases command', () => {
  const daemon = {
    listDatabases: jest.fn<DaemonClient['listDatabases']>(),
    getDatabase: jest.fn<DaemonClient['getDatabase']>(),
    createDatabase: jest.fn<DaemonClient['createDatabase']>(),
    updateDatabase: jest.fn<DaemonClient['updateDatabase']>(),
    removeDatabase: jest.fn<DaemonClient['removeDatabase']>(),
    listHealthChecks: jest.fn<DaemonClient['listHealthChecks']>(),
    listLatestHealthChecks: jest.fn<DaemonClient['listLatestHealthChecks']>(),
    listTags: jest.fn<DaemonClient['listTags']>(),
    listBackups: jest.fn<DaemonClient['listBackups']>(),
    listAllBackups: jest.fn<DaemonClient['listAllBackups']>(),
    getDefaultFolder: jest.fn<DaemonClient['getDefaultFolder']>(),
    startBackup: jest.fn<DaemonClient['startBackup']>(),
    listSchedules: jest.fn<DaemonClient['listSchedules']>(),
    saveSchedule: jest.fn<DaemonClient['saveSchedule']>(),
    pauseSchedule: jest.fn<DaemonClient['pauseSchedule']>(),
    removeSchedule: jest.fn<DaemonClient['removeSchedule']>(),
    prepareBackupTool: jest.fn<DaemonClient['prepareBackupTool']>(),
    testConnection: jest.fn<DaemonClient['testConnection']>(),
    testSavedConnection: jest.fn<DaemonClient['testSavedConnection']>(),
  };
  const log = jest.spyOn(console, 'log');
  const table = jest.spyOn(console, 'table');

  const run = (args: string) =>
    databasesCommand(daemon as unknown as DaemonClient).parseAsync(
      args.split(' '),
      { from: 'user' },
    );

  const refused = (args: string[]) => {
    const command = databasesCommand(daemon as unknown as DaemonClient);
    for (const sub of command.commands) {
      sub.exitOverride().configureOutput({ writeErr: () => undefined });
    }
    return command.parseAsync(args, { from: 'user' });
  };

  beforeEach(() => {
    jest.resetAllMocks();
    daemon.listTags.mockResolvedValue([
      local,
      { ...local, id: 'tag-2', name: 'prod' },
    ]);
    log.mockImplementation(() => undefined);
    table.mockImplementation(() => undefined);
    jest.mocked(readPassword).mockResolvedValue('secret');
    daemon.createDatabase.mockResolvedValue(database);
    daemon.updateDatabase.mockResolvedValue(database);
    const tested = {
      engine: DatabaseEngine.Postgres,
      serverVersion: 'PostgreSQL 17.12',
      serverMajor: 17,
      durationMs: 42,
    };
    daemon.testConnection.mockResolvedValue(tested);
    daemon.testSavedConnection.mockResolvedValue(tested);
    daemon.prepareBackupTool.mockResolvedValue({ name: 'pg_dump 17' });
    daemon.listBackups.mockResolvedValue([]);
    daemon.getDefaultFolder.mockResolvedValue({ folder: '/data/backups' });
    daemon.startBackup.mockResolvedValue([backup]);
    daemon.listSchedules.mockResolvedValue([schedule]);
  });

  it('prints the schedules', async () => {
    daemon.listDatabases.mockResolvedValue([database]);
    await run('schedule');
    expect(table).toHaveBeenCalledWith({
      [ID]: {
        name: 'Shop',
        schedule: 'Every day at 03:00, except Sat, Sun',
        next: 'Thu 2026-12-24 03:00',
      },
    });
  });

  it.each([
    ['--at 3:05 --except sat,Sun', '5 3 * * 1,2,3,4,5'],
    ['--at 03:00', '0 3 * * *'],
  ])('schedules with %s', async (options, cron) => {
    daemon.getDatabase.mockResolvedValue(database);
    await run(`schedule ${ID} ${options}`);
    expect(daemon.saveSchedule).toHaveBeenCalledWith(ID, { cron });
    expect(table).toHaveBeenCalled();
  });

  it('sends a cron expression as it is', async () => {
    daemon.getDatabase.mockResolvedValue(database);
    await refused(['schedule', ID, '--cron', '0 3 1 * *']);
    expect(daemon.saveSchedule).toHaveBeenCalledWith(ID, { cron: '0 3 1 * *' });
  });

  it('pauses, resumes and removes a schedule', async () => {
    daemon.getDatabase.mockResolvedValue(database);
    await run(`schedule ${ID} --pause`);
    await run(`schedule ${ID} --resume`);
    await run(`schedule ${ID} --remove`);
    expect(daemon.pauseSchedule.mock.calls).toEqual([
      [ID, true],
      [ID, false],
    ]);
    expect(daemon.removeSchedule).toHaveBeenCalledWith(ID);
    expect(daemon.saveSchedule).not.toHaveBeenCalled();
  });

  it.each([
    ['--at 03:00', 'give the id'],
    [`${ID} --at 25:00`, 'Use a time'],
    [`${ID} --at 03:00 --except foo`, 'Use days among'],
    [`${ID} --except sat`, 'needs --at'],
    [`${ID} --at 03:00 --except mon,tue,wed,thu,fri,sat,sun`, 'no day'],
    [`${ID} --at 03:00 --cron x`, 'cannot be used'],
    [`${ID} --pause --resume`, 'cannot be used'],
    [`${ID} --remove --at 03:00`, 'cannot be used'],
  ])('refuses schedule %s', async (args, message) => {
    await expect(refused(['schedule', ...args.split(' ')])).rejects.toThrow(
      message,
    );
    expect(daemon.saveSchedule).not.toHaveBeenCalled();
    expect(daemon.removeSchedule).not.toHaveBeenCalled();
  });

  it('prints the databases by id', async () => {
    daemon.listDatabases.mockResolvedValue([database]);
    await run('list');
    expect(table).toHaveBeenCalledWith({
      [ID]: expect.objectContaining({ name: 'Shop', password: 'yes' }),
    });
  });

  it('says when there are none', async () => {
    daemon.listDatabases.mockResolvedValue([]);
    await run('list');
    expect(log).toHaveBeenCalledWith('No databases.');
  });

  it('leaves the defaults to the daemon and asks no password', async () => {
    await run(ADD);
    expect(daemon.createDatabase).toHaveBeenCalledWith({
      name: 'Shop',
      engine: undefined,
      host: 'db',
      port: undefined,
      databaseName: 'shop',
      username: 'postgres',
      sslMode: undefined,
      tagId: 'tag-1',
      backupFormat: undefined,
      password: undefined,
    });
    expect(readPassword).not.toHaveBeenCalled();
  });

  it('adds and tests a file without host or user', async () => {
    const file = '--engine sqlite --database /data/notes.db';
    const sent = {
      engine: DatabaseEngine.Sqlite,
      databaseName: '/data/notes.db',
      host: undefined,
      username: undefined,
    };
    await run(`add --name Notes --tag local ${file}`);
    expect(daemon.createDatabase).toHaveBeenCalledWith(
      expect.objectContaining(sent),
    );
    await run(`test ${file}`);
    expect(daemon.testConnection).toHaveBeenCalledWith(
      expect.objectContaining(sent),
    );
  });

  it('sends the port as a number and the password asked for', async () => {
    await run(
      `${ADD} --engine postgres --port 5433 --ssl-mode require --password`,
    );
    expect(daemon.createDatabase).toHaveBeenCalledWith(
      expect.objectContaining({
        engine: DatabaseEngine.Postgres,
        port: 5433,
        sslMode: SslMode.Require,
        password: 'secret',
      }),
    );
  });

  it('sends the tag and the backup format', async () => {
    const changes = { tagId: 'tag-2', backupFormat: 'compressed' };
    const options = '--tag prod --backup-format compressed';
    await run(`${ADD.replace('--tag local ', '')} ${options}`);
    expect(daemon.createDatabase).toHaveBeenCalledWith(
      expect.objectContaining(changes),
    );
    await run(`update ${ID} ${options}`);
    expect(daemon.updateDatabase).toHaveBeenCalledWith(
      ID,
      expect.objectContaining(changes),
    );
  });

  it('says which tags exist when the one given does not', async () => {
    await expect(run(`update ${ID} --tag nope`)).rejects.toThrow(
      'No tag is named "nope". Tags: local, prod',
    );
    expect(daemon.updateDatabase).not.toHaveBeenCalled();
  });

  it('waits for the backup to end, then prints it', async () => {
    daemon.listBackups
      .mockResolvedValueOnce([backup])
      .mockResolvedValueOnce([done]);
    await run(`backup ${ID}`);
    expect(daemon.startBackup).toHaveBeenCalledWith(ID);
    expect(table).toHaveBeenCalledWith([
      expect.objectContaining({
        status: 'done',
        size: '1.5 KB',
        time: '4.2 s',
        result: '/backups/shop.sql',
      }),
    ]);
  });

  it('fails with the reason of a failed backup', async () => {
    daemon.listBackups.mockResolvedValue([
      { ...backup, status: BackupStatus.Failed, error: 'Disk full' },
    ]);
    await expect(run(`backup ${ID}`)).rejects.toThrow('Disk full');
  });

  it('waits for both formats, and shows the one that is done', async () => {
    const other: BackupResponse = {
      ...backup,
      id: 'b-2',
      format: BackupFormat.Compressed,
    };
    const failed = { ...other, status: BackupStatus.Failed, error: 'Full' };
    daemon.startBackup.mockResolvedValue([backup, other]);
    daemon.listBackups
      .mockResolvedValueOnce([done, other])
      .mockResolvedValueOnce([done, failed]);
    await expect(run(`backup ${ID}`)).rejects.toThrow('Full');
    expect(table).toHaveBeenCalledWith([
      expect.objectContaining({ format: 'SQL', status: 'done' }),
      expect.objectContaining({ format: 'BAK', status: 'failed' }),
    ]);
  });

  it('fails when the backup does not restore, once tested', async () => {
    const testing = { ...done, restoreTest: RestoreTestStatus.Running };
    daemon.listBackups.mockResolvedValueOnce([testing]).mockResolvedValueOnce([
      {
        ...done,
        restoreTest: RestoreTestStatus.Failed,
        restoreTestNote: 'Broken',
      },
    ]);
    await expect(run(`backup ${ID}`)).rejects.toThrow(
      'SQL: it does not restore: Broken',
    );
    expect(table).toHaveBeenCalledWith([
      expect.objectContaining({ status: 'done', restore: 'Restore failed' }),
    ]);
  });

  it('says why listed backups do not restore', async () => {
    const log = jest.spyOn(console, 'log').mockReturnValue(undefined);
    daemon.listBackups.mockResolvedValue([
      {
        ...done,
        restoreTest: RestoreTestStatus.Failed,
        restoreTestNote: 'Broken',
      },
    ]);
    await run(`backups ${ID}`);
    expect(log).toHaveBeenCalledWith('Restore failed: Broken');
  });

  it('succeeds when the restore could not be tested, and says why', async () => {
    const log = jest.spyOn(console, 'log').mockReturnValue(undefined);
    daemon.listBackups.mockResolvedValue([
      {
        ...done,
        restoreTest: RestoreTestStatus.Skipped,
        restoreTestNote: 'Podman is not installed',
      },
    ]);
    await run(`backup ${ID}`);
    expect(log).toHaveBeenCalledWith('Not tested: Podman is not installed');
  });

  it.each([
    ['--no-test-restore', false],
    ['--test-restore', true],
    ['--port 5433', undefined],
  ])('changes the restore test with %s', async (option, testRestore) => {
    daemon.updateDatabase.mockResolvedValue(database);
    await run(`update ${ID} ${option}`);
    expect(daemon.updateDatabase).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ testRestore }),
    );
  });

  it('lists the failures of all databases since a date', async () => {
    daemon.listDatabases.mockResolvedValue([database]);
    daemon.listAllBackups.mockResolvedValueOnce([
      done,
      { ...backup, status: BackupStatus.Failed, error: 'Disk full' },
    ]);
    await run('failures --since 2026-12-22');
    expect(daemon.listAllBackups).toHaveBeenCalledWith({
      since: dayjs('2026-12-22T00:00').toISOString(),
    });
    expect(table).toHaveBeenCalledWith([
      expect.objectContaining({
        database: 'Shop',
        reason: 'SQL: Disk full',
      }),
    ]);
    daemon.listAllBackups.mockResolvedValueOnce([]);
    await run('failures');
    expect(log).toHaveBeenCalledWith('No failed backups.');
  });

  it('lists the backups of all databases, by status', async () => {
    daemon.listDatabases.mockResolvedValue([database]);
    daemon.listAllBackups.mockResolvedValue([
      done,
      { ...backup, status: BackupStatus.Failed, error: 'Disk full' },
    ]);
    await run('backups');
    expect(table.mock.calls.at(-1)?.[0]).toHaveLength(2);
    await run('backups --status failed');
    expect(table).toHaveBeenLastCalledWith([
      expect.objectContaining({ database: 'Shop', result: 'Disk full' }),
    ]);
    await run('backups --status running');
    expect(log).toHaveBeenCalledWith('No running backups.');
  });

  it('finds databases and their backups by name and tag', async () => {
    const blog = {
      ...database,
      id: 'other',
      name: 'Blog',
      tag: { ...database.tag, name: 'dev' },
    };
    daemon.listTags.mockResolvedValue([local, { ...local, name: 'dev' }]);
    daemon.listDatabases.mockResolvedValue([database, blog]);
    daemon.listAllBackups.mockResolvedValue([
      done,
      { ...done, databaseId: 'other' },
    ]);
    await run('list --name BLO');
    expect(Object.keys(table.mock.calls.at(-1)?.[0] as object)).toEqual([
      'other',
    ]);
    await run('backups --tag dev');
    expect(table).toHaveBeenLastCalledWith([
      expect.objectContaining({ database: 'Blog' }),
    ]);
    await run('list --name shop --tag dev');
    expect(log).toHaveBeenCalledWith('No databases match.');
    await run('backups --name nothing');
    expect(log).toHaveBeenCalledWith('No backups match.');
    await expect(run('list --tag none')).rejects.toThrow('No tag is named');
    await expect(refused(['backups', ID, '--tag', 'dev'])).rejects.toThrow(
      'do not go with an id',
    );
  });

  it('says where backups go by default', async () => {
    daemon.listDatabases.mockResolvedValue([database]);
    await run('list');
    expect(log).toHaveBeenCalledWith('Default backup folder: /data/backups');
  });

  it('says when there are no backups', async () => {
    await run(`backups ${ID}`);
    expect(log).toHaveBeenCalledWith('No backups.');
  });

  it('keeps the backups of a removed database, and says where', async () => {
    daemon.listBackups.mockResolvedValue([done]);
    await run(`remove ${ID}`);
    expect(daemon.removeDatabase).toHaveBeenCalledWith(ID, undefined);
    expect(log).toHaveBeenLastCalledWith('Backups kept:\n/backups/shop.sql');
  });

  it('removes the backups too when asked', async () => {
    daemon.listBackups.mockResolvedValue([done]);
    await run(`remove ${ID} --remove-backups`);
    expect(daemon.removeDatabase).toHaveBeenCalledWith(ID, true);
    expect(log).toHaveBeenLastCalledWith('Backups removed: 1.');
  });

  it('keeps the password on update unless told to clear it', async () => {
    await run(`update ${ID} --name New`);
    expect(daemon.updateDatabase).toHaveBeenLastCalledWith(
      ID,
      expect.objectContaining({ name: 'New', password: undefined }),
    );
    await run(`update ${ID} --clear-password`);
    expect(daemon.updateDatabase).toHaveBeenLastCalledWith(
      ID,
      expect.objectContaining({ password: null }),
    );
  });

  it('tests a connection before it is added', async () => {
    await run('test --host db --database shop --user postgres --password');
    expect(daemon.testConnection).toHaveBeenCalledWith({
      host: 'db',
      databaseName: 'shop',
      username: 'postgres',
      password: 'secret',
    });
    expect(log.mock.calls.flat()).toEqual([
      'Connected (42 ms)',
      'Version: PostgreSQL 17.12',
      'Getting its backup tool ready…',
      'Backup tool: pg_dump 17',
    ]);
  });

  it('fails when the backup tool can’t be there', async () => {
    daemon.prepareBackupTool.mockRejectedValue(new Error('offline'));
    await expect(run(`test ${ID}`)).rejects.toThrow('offline');
    expect(log).toHaveBeenCalledWith('Connected (42 ms)');
  });

  it('tests a saved database, with changes', async () => {
    await run(`test ${ID} --port 5433`);
    expect(daemon.testSavedConnection).toHaveBeenCalledWith(ID, {
      port: 5433,
    });
  });

  it('prints the health of each database', async () => {
    const blog = { ...database, id: OTHER_ID, name: 'Blog' };
    daemon.listDatabases.mockResolvedValue([database, blog]);
    daemon.listLatestHealthChecks.mockResolvedValue([check]);
    await run('health');
    expect(table).toHaveBeenCalledWith({
      [ID]: expect.objectContaining({ name: 'Shop', status: 'up', ms: 42 }),
      [OTHER_ID]: { name: 'Blog', status: 'not checked yet' },
    });
  });

  it('prints a range of the checks of a database', async () => {
    const down = { ...check, isUp: false, durationMs: null, error: 'Refused' };
    daemon.listHealthChecks.mockResolvedValue({
      items: [down, check],
      total: 52,
    });
    await run(
      `health ${ID} --from 2026-12-22 --to 2026-12-22T10:30 --status down --page 2`,
    );
    expect(daemon.listHealthChecks).toHaveBeenCalledWith(ID, {
      from: dayjs('2026-12-22T00:00').toISOString(),
      to: dayjs('2026-12-22T10:30:59.999').toISOString(),
      status: HealthCheckStatus.Down,
      page: 2,
    });
    expect(log).toHaveBeenCalledWith('Page 2 of 4, 52 health checks');
    expect(table).toHaveBeenCalledWith([
      expect.objectContaining({
        status: HealthCheckStatus.Down,
        error: 'Refused',
      }),
      expect.objectContaining({ status: 'up', ms: 42 }),
    ]);
  });

  it('includes the whole last day', async () => {
    daemon.listHealthChecks.mockResolvedValue({ items: [], total: 0 });
    await run(`health ${ID} --from 2026-12-22 --to 2026-12-22`);
    expect(daemon.listHealthChecks).toHaveBeenCalledWith(ID, {
      from: dayjs('2026-12-22T00:00').toISOString(),
      to: dayjs('2026-12-22T23:59:59.999').toISOString(),
    });
  });

  it.each(['nope', '2026-13-45'])('refuses the date %s', async (date) => {
    await expect(refused(['health', ID, '--from', date])).rejects.toThrow(
      'Use a date like',
    );
    expect(daemon.listHealthChecks).not.toHaveBeenCalled();
  });

  it.each([
    ['get', ''],
    ['get', '.'],
    ['test', ''],
    ['health', ''],
    ['health', '..'],
    ['update', 'id-1'],
    ['remove', '.'],
  ])('refuses %s with the id "%s"', async (sub, id) => {
    await expect(refused([sub, id])).rejects.toThrow('Use an id');
    for (const call of Object.values(daemon)) {
      expect(call).not.toHaveBeenCalled();
    }
  });

  it('accepts an id typed in capitals', async () => {
    await run(`remove ${ID.toUpperCase()}`);
    expect(daemon.removeDatabase).toHaveBeenCalledWith(ID, undefined);
  });

  it('removes a database', async () => {
    await run(`remove ${ID}`);
    expect(daemon.removeDatabase).toHaveBeenCalledWith(ID, undefined);
  });
});
