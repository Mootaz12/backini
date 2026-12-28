import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import dayjs from 'dayjs';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import {
  BackupFormat,
  DaemonEvent,
  DatabaseEngine,
  ERRORS,
  SslMode,
} from '@backini/shared';
import type { ConnectionsService } from '@connections';
import { AppDataSource } from '@daemon-config';
import {
  DatabaseConnectionException,
  DatabaseNameTakenException,
  DatabaseNotFoundException,
} from '@daemon-exceptions/database.exception';
import { TagNotFoundException } from '@daemon-exceptions/tag.exception';
import { DatabaseDto } from '@databases/dto/database.dto';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { Tag } from '@databases/entities/tag.entity';
import { DatabasesService } from '@databases/services/databases.service';
import { TagsService } from '@databases/services/tags.service';
import { EventsService } from '@events';
import type { SecretsService } from '@secrets';
import type { BackupStorage } from '@storage';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

const LOCAL_ID = '1f0c3b52-6a7e-4d19-8c25-90e4b7d3a601';
const PROD_ID = '1f0c3b52-6a7e-4d19-8c25-90e4b7d3a603';

const request = (name: string, password?: string) => ({
  name,
  password,
  engine: DatabaseEngine.Postgres,
  host: 'localhost',
  port: 5432,
  databaseName: 'shop',
  username: 'postgres',
  sslMode: SslMode.Prefer,
  tagId: LOCAL_ID,
  backupFormat: BackupFormat.Sql,
  testRestore: true,
  backupFolder: null,
});

const secrets: Pick<SecretsService, 'encrypt' | 'decrypt'> = {
  encrypt: (plain) => `encrypted(${plain})`,
  decrypt: (encrypted) => encrypted.slice('encrypted('.length, -1),
};

const tested = {
  engine: DatabaseEngine.Postgres,
  serverVersion: 'PostgreSQL 17.12',
  serverMajor: 17,
  durationMs: 42,
};

const refused = new DatabaseConnectionException(
  ERRORS.Database.MISSING_ON_SERVER,
  'shop',
);

describe('DatabasesService', () => {
  let dataSource: DataSource;
  let service: DatabasesService;
  let emitted: DaemonEvent[];
  const testConnection = jest.fn<ConnectionsService['test']>();
  const checkFolder = jest.fn<BackupStorage['checkFolder']>();
  const prepareTool = jest.fn<ConnectionsService['prepareTool']>();

  const passwordOf = async (id: string) =>
    (await dataSource.getRepository(DatabaseEntry).findOneByOrFail({ id }))
      .password;

  beforeEach(async () => {
    checkFolder.mockReset();
    testConnection.mockReset().mockResolvedValue(tested);
    prepareTool.mockReset().mockRejectedValue(new Error('offline'));
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DatabaseEntry, Tag],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    const events = new EventsService();
    emitted = [];
    events.stream().subscribe((event) => emitted.push(event));
    service = new DatabasesService(
      dataSource.getRepository(DatabaseEntry),
      secrets as SecretsService,
      { test: testConnection, prepareTool } as unknown as ConnectionsService,
      events,
      new TagsService(
        dataSource.getRepository(Tag),
        dataSource.getRepository(DatabaseEntry),
        events,
      ),
      { checkFolder } as unknown as BackupStorage,
    );
  });

  afterEach(() => dataSource.destroy());

  it('has a migration that matches the entity', async () => {
    const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
    expect(upQueries).toEqual([]);
  });

  it('gets the backup tool ready, and saves without it', async () => {
    await service.create(request('Shop'));
    expect(prepareTool).toHaveBeenCalledWith(
      DatabaseEngine.Postgres,
      expect.objectContaining({ major: 17 }),
    );
  });

  it('saves a backup folder only once it can be used', async () => {
    const { id } = await service.create(request('Shop'));
    const backupFolder = '/mnt/disk';
    await service.update(id, { backupFolder });
    await service.update(id, { name: 'Shop 2' });
    await expect(service.findById(id)).resolves.toMatchObject({ backupFolder });
    checkFolder.mockRejectedValue(new Error('missing'));
    await expect(
      service.update(id, { backupFolder: '/mnt/none' }),
    ).rejects.toThrow('missing');
    await expect(
      service.create({ ...request('Blog'), backupFolder }),
    ).rejects.toThrow('missing');
    await expect(service.findAll()).resolves.toMatchObject([{ backupFolder }]);
    await expect(
      service.update(id, { backupFolder: '' }),
    ).resolves.toMatchObject({ backupFolder: null });
  });

  it('stores the password encrypted', async () => {
    const { id } = await service.create(request('Shop', ' p@ss '));
    await expect(passwordOf(id)).resolves.toBe('encrypted( p@ss )');
  });

  it("uses the engine's port when none is given", async () => {
    const database = { ...request('Shop'), port: undefined };
    await expect(service.create(database)).resolves.toMatchObject({
      engine: DatabaseEngine.Postgres,
      port: 5432,
    });
  });

  describe('a file', () => {
    const file = {
      ...request('Notes', 'secret'),
      engine: DatabaseEngine.Sqlite,
      databaseName: '/data/notes.db',
    };
    const target = {
      engine: DatabaseEngine.Sqlite,
      databaseName: '/data/notes.db',
      host: '',
      port: 0,
      username: '',
      password: null,
      sslMode: SslMode.Prefer,
    };

    it('is saved without what only a server has', async () => {
      const { id } = await service.create(file);
      expect(testConnection).toHaveBeenCalledWith(target);
      await expect(service.findTarget(id)).resolves.toEqual(target);
    });

    it('needs its full path', async () => {
      await expect(
        service.create({ ...file, databaseName: 'notes.db' }),
      ).rejects.toThrow('Give the full path of the database file: notes.db');
      expect(testConnection).not.toHaveBeenCalled();
    });

    it('can replace a server, whose password is forgotten', async () => {
      const { id } = await service.create(request('Shop', 'secret'));
      const { engine, databaseName } = file;
      await service.update(id, { engine, databaseName });
      await expect(service.findTarget(id)).resolves.toEqual(target);
    });

    it('can be replaced by a server, once it is complete', async () => {
      const { id } = await service.create(file);
      const engine = DatabaseEngine.Postgres;
      await expect(service.update(id, { engine })).rejects.toThrow(
        'Give the host and the user of the server',
      );
      const server = { databaseName: 'shop', host: 'db', username: 'me' };
      await service.update(id, { engine, ...server });
      await expect(service.findTarget(id)).resolves.toMatchObject({
        ...server,
        port: 5432,
        sslMode: SslMode.Prefer,
      });
    });
  });

  it('refuses a name that PostgreSQL would cut', async () => {
    await expect(
      service.create({ ...request('Shop'), databaseName: 'x'.repeat(64) }),
    ).rejects.toThrow('This database does not exist on the server');
  });

  it('keeps the password for the same server only', async () => {
    const { id } = await service.create(request('Shop', 'secret'));
    await service.update(id, { username: 'other', port: 5432 });
    await expect(passwordOf(id)).resolves.toBe('encrypted(secret)');
    testConnection.mockClear();
    for (const change of [
      { host: 'elsewhere' },
      { port: 5433 },
      { sslMode: SslMode.Disable },
    ]) {
      for (const send of [
        () => service.testSavedConnection(id, change),
        () => service.update(id, change),
      ]) {
        await expect(send()).rejects.toMatchObject({ code: 'E0113' });
      }
    }
    expect(testConnection).not.toHaveBeenCalled();
    await service.update(id, { port: 5433, password: 'new' });
    await expect(passwordOf(id)).resolves.toBe('encrypted(new)');
  });

  it('changes the tag and the backup format without the server', async () => {
    const { id } = await service.create(request('Shop'));
    testConnection.mockRejectedValue(refused);
    const backupFormat = BackupFormat.Compressed;
    await service.update(id, { tagId: PROD_ID, backupFormat });
    await expect(service.findById(id)).resolves.toMatchObject({
      tag: { id: PROD_ID, name: 'prod' },
      backupFormat,
    });
  });

  it('refuses a tag that does not exist, before connecting', async () => {
    const database = { ...request('Shop'), tagId: UNKNOWN_ID };
    await expect(service.create(database)).rejects.toThrow(
      TagNotFoundException,
    );
    expect(testConnection).not.toHaveBeenCalled();
    const { id } = await service.create(request('Shop'));
    await expect(service.update(id, { tagId: UNKNOWN_ID })).rejects.toThrow(
      TagNotFoundException,
    );
  });

  it('stores an empty password as none', async () => {
    const { id } = await service.create(request('Shop', ''));
    await expect(passwordOf(id)).resolves.toBeNull();
  });

  it('lists the newest first', async () => {
    for (const name of ['first', 'second', 'third']) {
      await service.create(request(name));
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const names = (await service.findAll()).map(({ name }) => name);
    expect(names).toEqual(['third', 'second', 'first']);
  });

  it('refuses a name already taken, on create and update', async () => {
    await service.create(request('Shop'));
    const { id } = await service.create(request('Blog'));
    await expect(service.create(request('Shop'))).rejects.toThrow(
      DatabaseNameTakenException,
    );
    await expect(service.update(id, { name: 'Shop' })).rejects.toThrow(
      DatabaseNameTakenException,
    );
  });

  it('returns DTOs, never the password', async () => {
    const created = await service.create(request('Shop', 'secret'));
    const updated = await service.update(created.id, { username: 'other' });
    const found = await service.findById(created.id);
    const [listed] = await service.findAll();
    for (const database of [created, updated, found, listed]) {
      expect(database).toBeInstanceOf(DatabaseDto);
      expect(database).toMatchObject({ name: 'Shop', hasPassword: true });
      expect(database).not.toHaveProperty('password');
    }
  });

  it('changes only the fields sent', async () => {
    const { id } = await service.create(request('Shop', 'secret'));
    await service.update(id, { username: 'other' });
    await expect(service.findById(id)).resolves.toMatchObject({
      name: 'Shop',
      username: 'other',
    });
    await expect(passwordOf(id)).resolves.toBe('encrypted(secret)');
  });

  it('refreshes updatedAt on update', async () => {
    const { id } = await service.create(request('Shop'));
    const old = dayjs('2020-01-01T00:00:00.000Z').toDate();
    await dataSource
      .getRepository(DatabaseEntry)
      .update({ id }, { updatedAt: old });
    const { updatedAt } = await service.update(id, { port: 5433 });
    expect(updatedAt.getTime()).toBeGreaterThan(old.getTime());
  });

  it.each([null, ''])('clears the password with %j', async (password) => {
    const { id } = await service.create(request('Shop', 'secret'));
    await service.update(id, { password });
    await expect(passwordOf(id)).resolves.toBeNull();
  });

  it('does not save a database it cannot connect to', async () => {
    testConnection.mockRejectedValue(refused);
    await expect(service.create(request('Shop', 'secret'))).rejects.toBe(
      refused,
    );
    await expect(service.findAll()).resolves.toEqual([]);
    expect(testConnection).toHaveBeenCalledWith(
      expect.objectContaining({ databaseName: 'shop', password: 'secret' }),
    );
  });

  it('keeps the old settings when the new ones do not work', async () => {
    const { id } = await service.create(request('Shop', 'secret'));
    testConnection.mockRejectedValue(refused);
    await expect(service.update(id, { databaseName: 'x' })).rejects.toBe(
      refused,
    );
    expect(testConnection).toHaveBeenLastCalledWith(
      expect.objectContaining({ databaseName: 'x', password: 'secret' }),
    );
    await expect(service.findById(id)).resolves.toMatchObject({
      databaseName: 'shop',
    });
  });

  it('renames without connecting', async () => {
    const { id } = await service.create(request('Shop'));
    testConnection.mockRejectedValue(refused);
    await expect(service.update(id, request('New'))).resolves.toMatchObject({
      name: 'New',
    });
  });

  it('does not bring back a database removed during the test', async () => {
    const { id } = await service.create(request('Shop'));
    testConnection.mockImplementation(async () => {
      await service.remove(id);
      return tested;
    });
    await expect(service.update(id, { port: 5433 })).rejects.toThrow(
      DatabaseNotFoundException,
    );
    await expect(service.findAll()).resolves.toEqual([]);
  });

  it('tests changes to a saved database without saving them', async () => {
    const { id } = await service.create(request('Shop', 'secret'));
    await expect(
      service.testSavedConnection(id, { port: 5433, password: null }),
    ).resolves.toBe(tested);
    expect(testConnection).toHaveBeenLastCalledWith(
      expect.objectContaining({ port: 5433, password: null }),
    );
    await service.testSavedConnection(id, {});
    expect(testConnection).toHaveBeenLastCalledWith(
      expect.objectContaining({ port: 5432, password: 'secret' }),
    );
  });

  it('says so when the saved password cannot be read', async () => {
    const { id } = await service.create(request('Shop', 'secret'));
    jest.spyOn(secrets, 'decrypt').mockImplementationOnce(() => {
      throw new Error('Unsupported state or unable to authenticate data');
    });
    const failure = service.testSavedConnection(id, {});
    await expect(failure).rejects.toThrow(DatabaseConnectionException);
    await expect(failure).rejects.toMatchObject({
      code: 'E0108',
      message: expect.stringContaining('secret.key'),
    });
  });

  it('removes a database and frees its name', async () => {
    const { id } = await service.create(request('Shop'));
    await service.remove(id);
    await expect(service.findAll()).resolves.toEqual([]);
    await expect(service.create(request('Shop'))).resolves.toBeDefined();
  });

  it('tells the clients about each change, not about failures', async () => {
    const { id } = await service.create(request('Shop'));
    await service.update(id, { name: 'New' });
    await service.remove(id);
    expect(emitted).toEqual(Array(3).fill(DaemonEvent.Databases));
    await expect(service.remove(id)).rejects.toThrow();
    expect(emitted).toHaveLength(3);
  });

  it('throws on an unknown id', async () => {
    await expect(service.findById(UNKNOWN_ID)).rejects.toThrow(
      DatabaseNotFoundException,
    );
    await expect(service.update(UNKNOWN_ID, {})).rejects.toThrow(
      DatabaseNotFoundException,
    );
    await expect(service.remove(UNKNOWN_ID)).rejects.toThrow(
      DatabaseNotFoundException,
    );
  });
});
