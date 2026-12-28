import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import dayjs from 'dayjs';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  HttpExceptionFilter,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import { BackupFormat, DatabaseEngine, SslMode } from '@backup-manager/shared';
import { DaemonClient } from '@backup-manager/shared/client';
import { DatabaseNotFoundException } from '@daemon-exceptions/database.exception';
import { DatabasesController } from '@databases/controllers/databases.controller';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { Tag } from '@databases/entities/tag.entity';
import { DatabasesService } from '@databases/services/databases.service';

const ID = '00000000-0000-4000-8000-000000000001';

const TAG_ID = '1f0c3b52-6a7e-4d19-8c25-90e4b7d3a603';

const entry = Object.assign(new DatabaseEntry(), {
  id: ID,
  createdAt: dayjs('2026-12-22T08:00:00.000Z').toDate(),
  updatedAt: dayjs('2026-12-22T09:00:00.000Z').toDate(),
  name: 'Shop',
  engine: DatabaseEngine.Postgres,
  host: 'localhost',
  port: 5432,
  databaseName: 'shop',
  username: 'postgres',
  password: 'encrypted-secret',
  sslMode: SslMode.Prefer,
  tag: Object.assign(new Tag(), { id: TAG_ID, name: 'prod', color: '#d0453c' }),
});

describe('DatabasesController', () => {
  const service = {
    findAll: jest.fn<DatabasesService['findAll']>(),
    findById: jest.fn<DatabasesService['findById']>(),
    create: jest.fn<DatabasesService['create']>(),
    testConnection: jest.fn<DatabasesService['testConnection']>(),
    testSavedConnection: jest.fn<DatabasesService['testSavedConnection']>(),
  };
  let app: INestApplication;
  let daemon: DaemonClient;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [DatabasesController],
      providers: [{ provide: DatabasesService, useValue: service }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    daemon = new DaemonClient(() => ({ url }));
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterAll(() => app.close());

  it('never returns the password', async () => {
    service.findAll.mockResolvedValue([entry.toDto()]);
    const databases = await daemon.listDatabases();
    expect(databases).toEqual([
      expect.objectContaining({ id: ID, hasPassword: true }),
    ]);
    expect(JSON.stringify(databases)).not.toContain('secret');
  });

  it('passes the defaults to the service', async () => {
    service.create.mockResolvedValue(entry.toDto());
    const body = {
      name: 'Shop',
      tagId: TAG_ID,
      host: 'localhost',
      databaseName: 'shop',
      username: 'postgres',
    };
    await daemon.createDatabase(body);
    expect(service.create).toHaveBeenCalledWith({
      ...body,
      engine: DatabaseEngine.Postgres,
      sslMode: SslMode.Prefer,
      backupFormat: BackupFormat.Both,
      testRestore: true,
      backupFolder: null,
    });
  });

  it('names the invalid field without calling the service', async () => {
    await expect(
      daemon.createDatabase({
        name: 'Shop',
        tagId: TAG_ID,
        host: 'localhost',
        port: 0,
        databaseName: 'shop',
        username: 'postgres',
      }),
    ).rejects.toThrow(/^port: /);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('answers a domain error with its code', async () => {
    service.findById.mockRejectedValue(new DatabaseNotFoundException(ID));
    await expect(daemon.getDatabase(ID)).rejects.toMatchObject({
      code: 'E0101',
    });
  });

  it('tests a connection that has no name yet', async () => {
    const connection = {
      host: 'localhost',
      databaseName: 'shop',
      username: 'postgres',
    };
    const result = {
      engine: DatabaseEngine.Postgres,
      serverVersion: 'PostgreSQL 17.12',
      serverMajor: 17,
      durationMs: 42,
    };
    service.testConnection.mockResolvedValue(result);
    service.testSavedConnection.mockResolvedValue(result);
    await expect(daemon.testConnection(connection)).resolves.toEqual(result);
    expect(service.testConnection).toHaveBeenCalledWith({
      ...connection,
      engine: DatabaseEngine.Postgres,
      sslMode: SslMode.Prefer,
    });
    await expect(
      daemon.testSavedConnection(ID, { port: 5433 }),
    ).resolves.toEqual(result);
    expect(service.testSavedConnection).toHaveBeenCalledWith(ID, {
      port: 5433,
    });
  });

  it('refuses an id that is not a uuid', async () => {
    await expect(daemon.getDatabase('abc')).rejects.toThrow(/uuid/i);
    expect(service.findById).not.toHaveBeenCalled();
  });
});
