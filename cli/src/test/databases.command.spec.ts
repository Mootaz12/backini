import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  DatabaseEngine,
  HealthCheckStatus,
  SslMode,
} from '@backup-manager/shared';
import type {
  DatabaseResponse,
  HealthCheckResponse,
} from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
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

const ADD = 'add --name Shop --host db --database shop --user postgres';

describe('databases command', () => {
  const daemon = {
    listDatabases: jest.fn<DaemonClient['listDatabases']>(),
    getDatabase: jest.fn<DaemonClient['getDatabase']>(),
    createDatabase: jest.fn<DaemonClient['createDatabase']>(),
    updateDatabase: jest.fn<DaemonClient['updateDatabase']>(),
    deleteDatabase: jest.fn<DaemonClient['deleteDatabase']>(),
    listHealthChecks: jest.fn<DaemonClient['listHealthChecks']>(),
    listLatestHealthChecks: jest.fn<DaemonClient['listLatestHealthChecks']>(),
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
    log.mockImplementation(() => undefined);
    table.mockImplementation(() => undefined);
    jest.mocked(readPassword).mockResolvedValue('secret');
    daemon.createDatabase.mockResolvedValue(database);
    daemon.updateDatabase.mockResolvedValue(database);
    const tested = { serverVersion: 'PostgreSQL 17.12', durationMs: 42 };
    daemon.testConnection.mockResolvedValue(tested);
    daemon.testSavedConnection.mockResolvedValue(tested);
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
      password: undefined,
    });
    expect(readPassword).not.toHaveBeenCalled();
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
      'Server: PostgreSQL 17.12',
    ]);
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
    expect(log).toHaveBeenCalledWith('Page 2 of 2, 52 health checks');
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
    expect(daemon.deleteDatabase).toHaveBeenCalledWith(ID);
  });

  it('removes a database', async () => {
    await run(`remove ${ID}`);
    expect(daemon.deleteDatabase).toHaveBeenCalledWith(ID);
  });
});
