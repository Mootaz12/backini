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
import { HttpExceptionFilter } from '@backup-manager/nest-shared';
import { DaemonClient } from '@backup-manager/shared/client';
import { BackupsService } from '@backups';
import { DatabasesService } from '@databases';
import { PodmanUnavailableException } from '@daemon-exceptions/backup.exception';
import { ImagesService } from '@restore-tests';
import { TestImagesController } from '@test-images/controllers/test-images.controller';
import { TestImagesService } from '@test-images/services/test-images.service';

const image = (name: string, isOurs: boolean, ...containers: string[]) => ({
  name,
  sizeBytes: 1024,
  downloadedAt: isOurs ? new Date('2026-12-24T08:00:00Z') : null,
  containers,
});

describe('test images', () => {
  const images = { findAll: jest.fn<ImagesService['findAll']>() };
  const backups = { findTestImages: jest.fn() };
  const databases = { findAll: jest.fn() };
  let app: INestApplication;
  let daemon: DaemonClient;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [TestImagesController],
      providers: [
        TestImagesService,
        { provide: ImagesService, useValue: images },
        { provide: BackupsService, useValue: backups },
        { provide: DatabasesService, useValue: databases },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    daemon = new DaemonClient(() => ({ url }));
  });

  beforeEach(() => {
    databases.findAll.mockReturnValue([
      { id: '1', name: 'Shop', testRestore: true },
      { id: '2', name: 'Blog', testRestore: false },
    ]);
    backups.findTestImages.mockReturnValue(
      new Map([
        ['1', ['db:17.2-small', 'db:17.2']],
        ['2', ['db:9.6']],
        ['gone', ['db:16']],
      ]),
    );
  });

  afterAll(() => app.close());

  it('says which ones are safe to remove, by version', async () => {
    images.findAll.mockResolvedValue([
      image('db:17.12', true, 'shop-db'),
      image('db:17.2', true),
      image('db:17.2-small', true),
      image('db:9.6', true),
      image('db:16', true),
      image('db:15', false),
      image('db:14', false, 'other'),
    ]);
    const found = await daemon.listTestImages();
    expect(
      found.map(({ name, status, databases }) => [name, status, ...databases]),
    ).toEqual([
      ['db:9.6', 'safe'],
      ['db:14', 'in-use'],
      ['db:15', 'not-ours'],
      ['db:16', 'safe'],
      ['db:17.2', 'needed', 'Shop'],
      ['db:17.2-small', 'needed', 'Shop'],
      ['db:17.12', 'in-use'],
    ]);
  });

  it('says that Podman does not answer', async () => {
    images.findAll.mockRejectedValue(new PodmanUnavailableException('Off'));
    await expect(daemon.listTestImages()).rejects.toMatchObject({
      code: 'E0210',
      message: 'Podman does not answer: Off',
    });
  });
});
