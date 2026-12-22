import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { DatabaseEngine, SslMode } from '@backup-manager/shared';
import type { DatabaseResponse } from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import { databasesCommand } from '../commands/databases.command';
import { readPassword } from '../helpers/password.helper';

jest.mock('../helpers/password.helper', () => ({ readPassword: jest.fn() }));

const database: DatabaseResponse = {
  id: 'id-1',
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

const ADD = 'add --name Shop --host db --database shop --user postgres';

describe('databases command', () => {
  const daemon = {
    listDatabases: jest.fn<DaemonClient['listDatabases']>(),
    createDatabase: jest.fn<DaemonClient['createDatabase']>(),
    updateDatabase: jest.fn<DaemonClient['updateDatabase']>(),
    deleteDatabase: jest.fn<DaemonClient['deleteDatabase']>(),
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
      'id-1': expect.objectContaining({ name: 'Shop', password: 'yes' }),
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
    await run('update id-1 --name New');
    expect(daemon.updateDatabase).toHaveBeenLastCalledWith(
      'id-1',
      expect.objectContaining({ name: 'New', password: undefined }),
    );
    await run('update id-1 --clear-password');
    expect(daemon.updateDatabase).toHaveBeenLastCalledWith(
      'id-1',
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
    await run('test id-1 --port 5433');
    expect(daemon.testSavedConnection).toHaveBeenCalledWith('id-1', {
      port: 5433,
    });
  });

  it('removes a database', async () => {
    await run('remove id-1');
    expect(daemon.deleteDatabase).toHaveBeenCalledWith('id-1');
  });
});
