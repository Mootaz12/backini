import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import dayjs from 'dayjs';
import { DataSource, Repository } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import {
  HttpExceptionFilter,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import {
  BackupFormat,
  DaemonEvent,
  DatabaseEngine,
  SslMode,
} from '@backup-manager/shared';
import { DaemonClient } from '@backup-manager/shared/client';
import { AppDataSource } from '@daemon-config';
import { BackupRunningException } from '@daemon-exceptions/backup.exception';
import { DatabaseNotFoundException } from '@daemon-exceptions/database.exception';
import type { BackupsService } from '@backups';
import { DatabaseEntry, Tag, type DatabasesService } from '@databases';
import { EventsService } from '@events';
import { SchedulesController } from '@schedules/controllers/schedules.controller';
import { Schedule } from '@schedules/entities/schedule.entity';
import { SchedulesService } from '@schedules/services/schedules.service';

const UNKNOWN = '00000000-0000-4000-8000-000000000001';
const cron = '0 3 * * *';

describe('Schedules', () => {
  let dataSource: DataSource;
  let repo: Repository<Schedule>;
  let entries: Repository<DatabaseEntry>;
  let service: SchedulesService;
  let app: INestApplication;
  let daemon: DaemonClient;
  let databaseId: string;
  let emitted: DaemonEvent[];
  const start = jest.fn<BackupsService['start']>();
  const backups = { start, isStopping: false };

  const addDatabase = async (name: string) => {
    const { id } = await entries.save(
      entries.create({
        name,
        engine: DatabaseEngine.Postgres,
        host: 'db',
        port: 5432,
        databaseName: 'shop',
        username: 'postgres',
        password: null,
        sslMode: SslMode.Prefer,
        tag: await dataSource.getRepository(Tag).findOneByOrFail({}),
        backupFormat: BackupFormat.Sql,
      }),
    );
    return id;
  };

  /** As when the computer was off for three days. */
  const missRuns = (id = databaseId) =>
    repo.update(
      { databaseId: id },
      { nextRunAt: dayjs().subtract(3, 'day').toDate() },
    );

  beforeEach(async () => {
    jest.resetAllMocks();
    backups.isStopping = false;
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DatabaseEntry, Tag, Schedule],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    repo = dataSource.getRepository(Schedule);
    entries = dataSource.getRepository(DatabaseEntry);
    const databases = {
      findById: async (id: string) => {
        const entry = await entries.findOneBy({ id });
        if (!entry) throw new DatabaseNotFoundException(id);
        return entry.toDto();
      },
    };
    const events = new EventsService();
    emitted = [];
    events.stream().subscribe((event) => emitted.push(event));
    service = new SchedulesService(
      repo,
      databases as unknown as DatabasesService,
      backups as unknown as BackupsService,
      events,
    );
    for (const method of ['warn', 'error'] as const) {
      jest.spyOn(service['logger'], method).mockReturnValue(undefined);
    }
    databaseId = await addDatabase('Shop');
    const module = await Test.createTestingModule({
      controllers: [SchedulesController],
      providers: [{ provide: SchedulesService, useValue: service }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    daemon = new DaemonClient(() => ({ url }));
  });

  afterEach(async () => {
    await app.close();
    await dataSource.destroy();
  });

  it('keeps one schedule per database, with its next run', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await daemon.saveSchedule(databaseId, { cron: ' 30 4 * * * ' });
    const [schedule, ...others] = await daemon.listSchedules();
    expect(others).toEqual([]);
    expect(schedule).toMatchObject({ cron: '30 4 * * *', isPaused: false });
    expect(dayjs(schedule.nextRunAt).format('HH:mm')).toBe('04:30');
    expect(emitted).toEqual([DaemonEvent.Schedules, DaemonEvent.Schedules]);
  });

  it('refuses a bad expression and an unknown database', async () => {
    await expect(
      daemon.saveSchedule(databaseId, { cron: 'hello' }),
    ).rejects.toThrow('Use a cron expression');
    await expect(daemon.saveSchedule(UNKNOWN, { cron })).rejects.toMatchObject({
      code: 'E0101',
    });
  });

  it('says when there is nothing to pause or remove', async () => {
    const missing = { code: 'E0401' };
    await expect(daemon.pauseSchedule(databaseId, true)).rejects.toMatchObject(
      missing,
    );
    await expect(daemon.removeSchedule(databaseId)).rejects.toMatchObject(
      missing,
    );
  });

  it('goes away on request, or with its database', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await daemon.removeSchedule(databaseId);
    expect(await daemon.listSchedules()).toEqual([]);
    await daemon.saveSchedule(databaseId, { cron });
    await entries.delete({ id: databaseId });
    expect(await daemon.listSchedules()).toEqual([]);
  });

  it('waits for the time', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await repo.update(
      { databaseId },
      { nextRunAt: dayjs().add(1, 'minute').toDate() },
    );
    await service.runDue();
    expect(start).not.toHaveBeenCalled();
  });

  it('leaves a run for the next start when the daemon is stopping', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await missRuns();
    backups.isStopping = true;
    start.mockRejectedValueOnce(new Error('Stopping'));
    await service.runDue();
    backups.isStopping = false;
    await service.runDue();
    expect(start).toHaveBeenCalledTimes(2);
  });

  it('takes the last of two first schedules saved at once', async () => {
    jest.spyOn(repo, 'findOneBy').mockResolvedValueOnce(null);
    await repo.insert({ databaseId, cron, nextRunAt: new Date() });
    await daemon.saveSchedule(databaseId, { cron: '0 4 * * *' });
    await expect(daemon.listSchedules()).resolves.toMatchObject([
      { cron: '0 4 * * *' },
    ]);
  });

  it('makes up for all the missed runs with one backup', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await missRuns();
    const [{ nextRunAt }] = await daemon.listSchedules();
    expect(dayjs(nextRunAt).isAfter(dayjs())).toBe(true);
    await service.runDue();
    await service.runDue();
    expect(start.mock.calls).toEqual([[databaseId]]);
  });

  it('does nothing while paused, even when edited, nor once resumed', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await missRuns();
    await daemon.pauseSchedule(databaseId, true);
    const edited = await daemon.saveSchedule(databaseId, { cron: '0 4 * * *' });
    expect(edited).toMatchObject({ isPaused: true, nextRunAt: null });
    await service.runDue();
    await daemon.pauseSchedule(databaseId, false);
    await service.runDue();
    expect(start).not.toHaveBeenCalled();
  });

  it.each([new BackupRunningException('Shop'), new Error('Disk full')])(
    'skips a run that can’t start, and still runs the others: %s',
    async (error) => {
      const otherId = await addDatabase('Blog');
      for (const id of [databaseId, otherId]) {
        await daemon.saveSchedule(id, { cron });
        await missRuns(id);
      }
      start.mockRejectedValueOnce(error);
      await service.runDue();
      await service.runDue();
      expect(start).toHaveBeenCalledTimes(2);
    },
  );

  it('keeps a change made while its backup starts', async () => {
    await daemon.saveSchedule(databaseId, { cron });
    await missRuns();
    start.mockImplementation(async () => {
      await service.pause(databaseId, { isPaused: true });
      return undefined as never;
    });
    await service.runDue();
    expect((await daemon.listSchedules())[0].isPaused).toBe(true);
  });
});
