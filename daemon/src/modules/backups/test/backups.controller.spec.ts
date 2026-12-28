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
import { AllBackupsController } from '@backups/controllers/all-backups.controller';
import { Backup } from '@backups/entities/backup.entity';
import { BackupsService } from '@backups/services/backups.service';

const ID = '00000000-0000-4000-8000-000000000001';
const backup = Object.assign(new Backup(), { id: ID, databaseId: ID }).toDto();

describe('BackupsController', () => {
  const service = {
    defaultFolder: '/data/backups',
    findAll: jest.fn<BackupsService['findAll']>(),
    findOfAll: jest.fn<BackupsService['findOfAll']>(),
    start: jest.fn<BackupsService['start']>(),
    removeDatabase: jest.fn<BackupsService['removeDatabase']>(),
  };
  let app: INestApplication;
  let daemon: DaemonClient;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [BackupsController, AllBackupsController],
      providers: [{ provide: BackupsService, useValue: service }],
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

  it('lists the backups of all databases, or since a date', async () => {
    service.findOfAll.mockResolvedValue([backup]);
    const since = '2026-12-22T09:00:00.000Z';
    await expect(daemon.listAllBackups({ since })).resolves.toHaveLength(1);
    await daemon.listAllBackups();
    expect(service.findOfAll.mock.calls).toEqual([[{ since }], [{}]]);
    await expect(daemon.listAllBackups({ since: 'yesterday' })).rejects.toThrow(
      'since',
    );
  });

  it('says where backups go by default', async () => {
    await expect(daemon.getDefaultFolder()).resolves.toEqual({
      folder: '/data/backups',
    });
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
    await daemon.removeDatabase(ID);
    expect(service.removeDatabase).toHaveBeenLastCalledWith(ID, false);
    await daemon.removeDatabase(ID, true);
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
