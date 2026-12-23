import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import dayjs from 'dayjs';
import { filter, firstValueFrom } from 'rxjs';
import { DataSource, Repository } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import {
  BackupFormat,
  BACKUPS_KEPT,
  BackupStatus,
  DatabaseEngine,
  ERRORS,
  SslMode,
} from '@backup-manager/shared';
import { AppDataSource } from '@daemon-config';
import { DatabaseNotFoundException } from '@daemon-exceptions/database.exception';
import { Backup } from '@backups/entities/backup.entity';
import { BackupsService } from '@backups/services/backups.service';
import type { ConnectionsService } from '@connections';
import { DatabaseEntry, Tag, type DatabasesService } from '@databases';
import { EventsService } from '@events';
import type { BackupStorage } from '@storage';

const content = {} as AsyncIterable<Buffer>;

describe('BackupsService', () => {
  let dataSource: DataSource;
  let repo: Repository<Backup>;
  let entries: Repository<DatabaseEntry>;
  let events: EventsService;
  let service: BackupsService;
  let databaseId: string;
  const storage = {
    save: jest.fn<BackupStorage['save']>(),
    delete: jest.fn<BackupStorage['delete']>(),
    deleteUnfinished: jest.fn<BackupStorage['deleteUnfinished']>(),
  };
  const dump = jest.fn<ConnectionsService['dump']>();

  const databases = {
    findById: async (id: string) => {
      const entry = await entries.findOneBy({ id });
      if (!entry) throw new DatabaseNotFoundException(id);
      return entry.toDto();
    },
    remove: jest.fn<DatabasesService['remove']>(),
    findTarget: (id: string) => entries.findOneByOrFail({ id }),
  };

  const statuses = async () =>
    (await service.findAll(databaseId)).map(({ status }) => status);

  /** Starts a backup and waits for its end. */
  const backUp = async () => {
    await service.start(databaseId);
    if (!service['running'].has(databaseId)) return;
    await firstValueFrom(
      events.stream().pipe(filter(() => !service['running'].size)),
    );
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    databases.remove.mockImplementation(async (id) => {
      await entries.delete({ id });
    });
    dump.mockReturnValue(content);
    storage.save.mockImplementation((name) =>
      Promise.resolve({ location: `/backups/${name}`, sizeBytes: 1536 }),
    );
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DatabaseEntry, Tag, Backup],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    repo = dataSource.getRepository(Backup);
    entries = dataSource.getRepository(DatabaseEntry);
    events = new EventsService();
    service = new BackupsService(
      repo,
      databases as unknown as DatabasesService,
      { dump } as unknown as ConnectionsService,
      storage,
      events,
    );
    ({ id: databaseId } = await entries.save(
      entries.create({
        name: 'Shop',
        engine: DatabaseEngine.Postgres,
        host: 'db',
        port: 5432,
        databaseName: 'shop',
        username: 'postgres',
        password: null,
        sslMode: SslMode.Prefer,
        tag: await dataSource.getRepository(Tag).findOneByOrFail({}),
        backupFormat: BackupFormat.Compressed,
      }),
    ));
  });

  afterEach(() => dataSource.destroy());

  it('has a migration that matches the entity', async () => {
    const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
    expect(upQueries).toEqual([]);
  });

  it('answers while it runs, then records the file', async () => {
    let finish: () => void = () => undefined;
    storage.save.mockImplementation(
      (name) =>
        new Promise((resolve) => {
          finish = () => resolve({ location: name, sizeBytes: 1536 });
        }),
    );
    const started = await service.start(databaseId);
    expect(started.status).toBe(BackupStatus.Running);
    await expect(service.start(databaseId)).rejects.toMatchObject({
      code: ERRORS.Backup.RUNNING.code,
    });
    await expect(
      service.removeDatabase(databaseId, false),
    ).rejects.toMatchObject({ code: ERRORS.Backup.RUNNING.code });
    await new Promise((resolve) => setTimeout(resolve, 20));
    const ended = firstValueFrom(events.stream());
    finish();
    await ended;
    const [backup] = await service.findAll(databaseId);
    expect(backup).toMatchObject({
      id: started.id,
      status: BackupStatus.Done,
      sizeBytes: 1536,
      error: null,
    });
    expect(backup.location).toMatch(
      /^backup_local_db@shop_\d{4}-\d\d-\d\d_\d\d:\d\d\.bak$/,
    );
    expect(storage.save).toHaveBeenCalledWith(expect.any(String), content);
    expect(dump).toHaveBeenCalledWith(
      expect.objectContaining({ databaseName: 'shop' }),
      BackupFormat.Compressed,
      expect.any(AbortSignal),
    );
  });

  it('records why it failed, and can run again', async () => {
    storage.save.mockRejectedValueOnce(new Error('Disk full'));
    await backUp();
    await expect(service.findAll(databaseId)).resolves.toMatchObject([
      { status: BackupStatus.Failed, error: 'Disk full', location: null },
    ]);
    await backUp();
    await expect(statuses()).resolves.toContain(BackupStatus.Done);
  });

  it('keeps the last ones; failures never push out a good one', async () => {
    const old = (status: BackupStatus) =>
      Array.from({ length: BACKUPS_KEPT }, (_, index) => ({
        databaseId,
        status,
        location: status === BackupStatus.Done ? `/old/${index}` : null,
        createdAt: dayjs()
          .subtract(index + 1, 'hour')
          .toDate(),
      }));
    await repo.insert([...old(BackupStatus.Done), ...old(BackupStatus.Failed)]);
    storage.save.mockRejectedValueOnce(new Error('Disk full'));
    await backUp();
    expect(storage.delete).not.toHaveBeenCalled();
    await backUp();
    expect(storage.delete.mock.calls).toEqual([[`/old/${BACKUPS_KEPT - 1}`]]);
    await expect(repo.countBy({ status: BackupStatus.Done })).resolves.toBe(
      BACKUPS_KEPT,
    );
    await expect(repo.countBy({ status: BackupStatus.Failed })).resolves.toBe(
      BACKUPS_KEPT,
    );
  });

  it('deletes the files with the database when asked', async () => {
    await backUp();
    const [{ location }] = await service.findAll(databaseId);
    await service.removeDatabase(databaseId, true);
    expect(storage.delete.mock.calls).toEqual([[location]]);
    await expect(entries.count()).resolves.toBe(0);
  });

  it('keeps the database when its files can not be deleted', async () => {
    await backUp();
    storage.delete.mockRejectedValueOnce(new Error('Read-only disk'));
    await expect(service.removeDatabase(databaseId, true)).rejects.toThrow(
      'Read-only disk',
    );
    await expect(statuses()).resolves.toEqual([BackupStatus.Done]);
    await backUp();
    await expect(statuses()).resolves.toHaveLength(2);
  });

  it('starts no backup while the database is being removed', async () => {
    await backUp();
    let finish: () => void = () => undefined;
    storage.delete.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const removed = service.removeDatabase(databaseId, true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await expect(service.start(databaseId)).rejects.toThrow();
    finish();
    await removed;
    expect(storage.save).toHaveBeenCalledTimes(1);
  });

  it('stops the running backups with the daemon, as failed', async () => {
    storage.save.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          const signal = dump.mock.calls[0][2];
          signal.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    await service.start(databaseId);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await service.onModuleDestroy();
    await expect(service.findAll(databaseId)).resolves.toMatchObject([
      {
        status: BackupStatus.Failed,
        error: ERRORS.Backup.INTERRUPTED.langs.en,
      },
    ]);
  });

  it('gives a single, valid file name', async () => {
    await entries.update(databaseId, {
      host: 'h'.repeat(255),
      databaseName: '../../é/\n',
      backupFormat: BackupFormat.Sql,
    });
    await backUp();
    const [name] = storage.save.mock.calls[0];
    expect(name).toMatch(/^backup_local_h{100}@\.\._\.\._é___.*\.sql$/);
    expect(Buffer.byteLength(name)).toBeLessThan(255);
  });

  it('keeps the files when only the database is removed', async () => {
    await backUp();
    await service.removeDatabase(databaseId, false);
    await expect(repo.count()).resolves.toBe(0);
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('marks what a stopped daemon left running as failed', async () => {
    await repo.insert({ databaseId });
    await service.recover();
    await expect(service.findAll(databaseId)).resolves.toMatchObject([
      {
        status: BackupStatus.Failed,
        error: ERRORS.Backup.INTERRUPTED.langs.en,
      },
    ]);
    expect(storage.deleteUnfinished).toHaveBeenCalled();
  });

  it('refuses an unknown database', async () => {
    const unknown = '00000000-0000-4000-8000-000000000000';
    for (const call of [
      service.start(unknown),
      service.findAll(unknown),
      service.removeDatabase(unknown, true),
    ]) {
      await expect(call).rejects.toThrow(DatabaseNotFoundException);
    }
  });
});
