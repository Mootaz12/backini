import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  HttpExceptionFilter,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import { DaemonClient } from '@backup-manager/shared/client';
import { BackupRunningException } from '@daemon-exceptions/backup.exception';
import { BackupsController } from '@backups/controllers/backups.controller';
import { FailedBackupsController } from '@backups/controllers/failed-backups.controller';
import { Backup } from '@backups/entities/backup.entity';
import { BackupsService } from '@backups/services/backups.service';

const ID = '00000000-0000-4000-8000-000000000001';
const backup = Object.assign(new Backup(), { id: ID, databaseId: ID }).toDto();

describe('BackupsController', () => {
  const service = {
    findAll: jest.fn<BackupsService['findAll']>(),
    findFailed: jest.fn<BackupsService['findFailed']>(),
    start: jest.fn<BackupsService['start']>(),
    removeDatabase: jest.fn<BackupsService['removeDatabase']>(),
  };
  let app: INestApplication;
  let daemon: DaemonClient;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [BackupsController, FailedBackupsController],
      providers: [{ provide: BackupsService, useValue: service }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    daemon = new DaemonClient(await app.getUrl());
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterAll(() => app.close());

  it('lists the failures since a date', async () => {
    service.findFailed.mockResolvedValue([backup]);
    const since = '2026-12-22T09:00:00.000Z';
    await expect(daemon.listFailedBackups({ since })).resolves.toHaveLength(1);
    await daemon.listFailedBackups();
    expect(service.findFailed.mock.calls).toEqual([[{ since }], [{}]]);
    await expect(
      daemon.listFailedBackups({ since: 'yesterday' }),
    ).rejects.toThrow('since');
  });

  it('lists and starts the backups of a database', async () => {
    service.findAll.mockResolvedValue([backup]);
    service.start.mockResolvedValue([backup]);
    await expect(daemon.listBackups(ID)).resolves.toHaveLength(1);
    await expect(daemon.startBackup(ID)).resolves.toMatchObject([{ id: ID }]);
    expect(service.findAll).toHaveBeenCalledWith(ID);
    expect(service.start).toHaveBeenCalledWith(ID);
  });

  it('removes a database, keeping its backups unless asked', async () => {
    await daemon.deleteDatabase(ID);
    expect(service.removeDatabase).toHaveBeenLastCalledWith(ID, false);
    await daemon.deleteDatabase(ID, true);
    expect(service.removeDatabase).toHaveBeenLastCalledWith(ID, true);
  });

  it('refuses a second backup at the same time', async () => {
    service.start.mockRejectedValue(new BackupRunningException('Shop'));
    await expect(daemon.startBackup(ID)).rejects.toMatchObject({
      code: 'E0201',
      message: 'A backup of this database is running: Shop',
    });
  });
});
