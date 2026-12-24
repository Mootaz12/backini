import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import dayjs from 'dayjs';
import { DataSource, Repository } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import {
  DaemonEvent,
  DatabaseEngine,
  ERRORS,
  HealthCheckStatus,
  SslMode,
} from '@backup-manager/shared';
import { AppDataSource } from '@daemon-config';
import {
  DatabaseConnectionException,
  DatabaseNotFoundException,
} from '@daemon-exceptions/database.exception';
import { DatabaseEntry, Tag, type DatabasesService } from '@databases';
import { EventsService } from '@events';
import { HealthCheckDto } from '@health-checks/dto/health-check.dto';
import { HealthCheck } from '@health-checks/entities/health-check.entity';
import { HealthChecksService } from '@health-checks/services/health-checks.service';

const tested = {
  engine: DatabaseEngine.Postgres,
  serverVersion: 'PostgreSQL 17.12',
  serverMajor: 17,
  durationMs: 42,
};

const unreachable = new DatabaseConnectionException(
  ERRORS.Database.SERVER_UNREACHABLE,
  'localhost:5432',
);

describe('HealthChecksService', () => {
  let dataSource: DataSource;
  let entries: Repository<DatabaseEntry>;
  let service: HealthChecksService;
  let events: EventsService;
  const test = jest.fn<DatabasesService['testSavedConnection']>();

  const add = async (name: string) => {
    const entry = entries.create({
      name,
      engine: DatabaseEngine.Postgres,
      host: 'localhost',
      port: 5432,
      databaseName: 'shop',
      username: 'postgres',
      password: null,
      sslMode: SslMode.Prefer,
      tag: await dataSource.getRepository(Tag).findOneByOrFail({}),
    });
    return (await entries.save(entry)).id;
  };

  const databases = {
    findAll: async () => (await entries.find()).map((entry) => entry.toDto()),
    findById: async (id: string) => {
      const entry = await entries.findOneBy({ id });
      if (!entry) throw new DatabaseNotFoundException(id);
      return entry.toDto();
    },
    testSavedConnection: test,
  };

  const checkTwice = async () => {
    await service.checkAll();
    await new Promise((resolve) => setTimeout(resolve, 5));
    test.mockRejectedValue(unreachable);
    await service.checkAll();
  };

  beforeEach(async () => {
    test.mockReset().mockResolvedValue(tested);
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DatabaseEntry, Tag, HealthCheck],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    entries = dataSource.getRepository(DatabaseEntry);
    events = new EventsService();
    service = new HealthChecksService(
      dataSource.getRepository(HealthCheck),
      databases as unknown as DatabasesService,
      events,
    );
  });

  afterEach(() => dataSource.destroy());

  it('has a migration that matches the entity', async () => {
    const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
    expect(upQueries).toEqual([]);
  });

  it('saves whether each database is up, and why not', async () => {
    const up = await add('Up');
    const down = await add('Down');
    test.mockImplementation((id) =>
      id === up ? Promise.resolve(tested) : Promise.reject(unreachable),
    );
    await service.checkAll();
    const checks = await service.findLatest();
    expect(checks).toHaveLength(2);
    expect(checks[0]).toBeInstanceOf(HealthCheckDto);
    expect(checks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          databaseId: up,
          isUp: true,
          durationMs: 42,
          error: null,
        }),
        expect.objectContaining({
          databaseId: down,
          isUp: false,
          durationMs: null,
          error: unreachable.message,
        }),
      ]),
    );
  });

  it('tells the clients once the results are saved', async () => {
    await add('Shop');
    const saved: Promise<number>[] = [];
    events.stream().subscribe((event) => {
      expect(event).toBe(DaemonEvent.HealthChecks);
      saved.push(dataSource.getRepository(HealthCheck).count());
    });
    await service.checkAll();
    await expect(Promise.all(saved)).resolves.toEqual([1]);
  });

  it('keeps every check, newest first', async () => {
    const id = await add('Shop');
    await checkTwice();
    const { items } = await service.findPage(id, { page: 1 });
    expect(items.map(({ isUp }) => isUp)).toEqual([false, true]);
    await expect(service.findLatest()).resolves.toEqual([items[0]]);
  });

  it('pages through a range, both ends included', async () => {
    const databaseId = await add('Shop');
    const at = (minute: number) =>
      dayjs('2026-12-22T09:00:00.000Z').add(minute, 'minute').toDate();
    await dataSource.getRepository(HealthCheck).insert(
      Array.from({ length: 60 }, (_, minute) => ({
        databaseId,
        isUp: true,
        durationMs: minute,
        createdAt: at(minute),
      })),
    );
    const find = async (query: {
      from?: string;
      to?: string;
      page: number;
    }) => {
      const { items, total } = await service.findPage(databaseId, query);
      return { total, minutes: items.map(({ durationMs }) => durationMs) };
    };
    const from = at(10).toISOString();
    const to = at(12).toISOString();

    await expect(find({ from, to, page: 1 })).resolves.toEqual({
      total: 3,
      minutes: [12, 11, 10],
    });
    await expect(find({ from, page: 1 })).resolves.toMatchObject({ total: 50 });
    await expect(find({ to, page: 1 })).resolves.toMatchObject({ total: 13 });
    await expect(find({ page: 2 })).resolves.toEqual({
      total: 60,
      minutes: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
    });
  });

  it('finds only the checks with a status', async () => {
    const id = await add('Shop');
    await checkTwice();
    const find = (status: HealthCheckStatus) =>
      service.findPage(id, { status, page: 1 });
    await expect(find(HealthCheckStatus.Down)).resolves.toMatchObject({
      total: 1,
      items: [{ isUp: false }],
    });
    await expect(find(HealthCheckStatus.Up)).resolves.toMatchObject({
      total: 1,
      items: [{ isUp: true }],
    });
  });

  it('does not start a run while one is going on', async () => {
    const id = await add('Shop');
    await Promise.all([service.checkAll(), service.checkAll()]);
    await expect(service.findPage(id, { page: 1 })).resolves.toMatchObject({
      total: 1,
    });
    await service.checkAll();
    await expect(service.findPage(id, { page: 1 })).resolves.toMatchObject({
      total: 2,
    });
  });

  it('saves nothing for a database removed during its check', async () => {
    const id = await add('Shop');
    test.mockImplementation(async () => {
      await entries.delete({ id });
      return tested;
    });
    const logFailure = jest.spyOn(service['logger'], 'error');
    await service.checkAll();
    expect(logFailure).not.toHaveBeenCalled();
    await expect(dataSource.getRepository(HealthCheck).count()).resolves.toBe(
      0,
    );
  });

  it('saves nothing for a database edited during its check', async () => {
    const id = await add('Shop');
    test.mockImplementation(async () => {
      const updatedAt = dayjs().add(1, 'minute').toDate();
      await entries.update({ id }, { host: 'other', updatedAt });
      throw unreachable;
    });
    await service.checkAll();
    await expect(dataSource.getRepository(HealthCheck).count()).resolves.toBe(
      0,
    );
  });

  it('logs its own failures instead of saying the database is down', async () => {
    const id = await add('Shop');
    const failure = new Error('EACCES: secret.key');
    test.mockRejectedValue(failure);
    const log = jest.spyOn(service['logger'], 'error').mockReturnValue();
    await service.checkAll();
    expect(log).toHaveBeenCalledWith(expect.any(String), failure);
    await expect(service.findPage(id, { page: 1 })).resolves.toMatchObject({
      total: 0,
    });
  });

  it('removes the checks older than 30 days', async () => {
    const databaseId = await add('Shop');
    const old = dayjs().subtract(30, 'day');
    await dataSource.getRepository(HealthCheck).insert(
      [old.subtract(1, 'minute'), old.add(1, 'minute')].map((date, index) => ({
        databaseId,
        isUp: true,
        durationMs: index,
        createdAt: date.toDate(),
      })),
    );
    await service.checkAll();
    const { items } = await service.findPage(databaseId, { page: 1 });
    expect(items.map(({ durationMs }) => durationMs)).toEqual([42, 1]);
  });

  it('removes the checks of a removed database', async () => {
    const id = await add('Shop');
    await service.checkAll();
    await entries.delete({ id });
    await expect(dataSource.getRepository(HealthCheck).count()).resolves.toBe(
      0,
    );
    await expect(service.findPage(id, { page: 1 })).rejects.toThrow(
      DatabaseNotFoundException,
    );
  });
});
