import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { AppDataSource } from '@daemon-config';
import type { ConnectionsService } from '@connections';
import { DownloadedImage } from '@restore-tests/entities/downloaded-image.entity';
import { PodmanService } from '@restore-tests/services/podman.service';
import { ImagesService } from '@restore-tests/services/images.service';

describe('ImagesService', () => {
  const { PATH } = process.env;
  const { signal } = new AbortController();
  let folder: string;
  let dataSource: DataSource;
  let service: ImagesService;

  const install = async (script: string) => {
    const path = join(folder, 'podman');
    await writeFile(path, `#!/bin/sh\ncase "$*" in\n${script}\nesac\n`);
    await chmod(path, 0o755);
  };

  /** Answers of a Podman that has these images. */
  const has = (...images: { Id: string; RepoTags: string[] }[]) => {
    const answer = JSON.stringify(
      images.map((image) => ({ ...image, Size: 1024 })),
    );
    return `"image ls"*) echo '${images.map(({ Id }) => Id).join('\n')}' ;;
"image inspect"*) echo '${answer}' ;;
*ancestor=busy*) echo shop-db ;;`;
  };

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'images-'));
    process.env.PATH = `${folder}:${PATH}`;
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DownloadedImage],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    service = new ImagesService(
      dataSource.getRepository(DownloadedImage),
      { testImageRepositories: () => ['db'] } as unknown as ConnectionsService,
      new PodmanService(),
    );
  });

  afterEach(async () => {
    process.env.PATH = PATH;
    await dataSource.destroy();
    await rm(folder, { recursive: true });
  });

  /** Missing at first, then there once downloaded. */
  const download = async (name: string, Id: string) => {
    const flag = join(folder, 'pulled');
    await rm(flag, { force: true });
    await install(`"image inspect docker.io/library/${name}")
  test -f ${flag} || exit 1
  echo '[{"Id":"${Id}"}]' ;;
"pull"*) touch ${flag} ;;`);
    await expect(service.get([name], signal)).resolves.toBe(name);
  };

  it('knows which images it downloaded, and what uses each', async () => {
    await download('db:1.2', 'ours');
    await install(
      has(
        { Id: 'ours', RepoTags: ['docker.io/library/db:1.2'] },
        {
          Id: 'busy',
          RepoTags: ['docker.io/library/db:1', 'quay.io/other/db:1'],
        },
      ),
    );
    await expect(service.get(['db:1'], signal)).resolves.toBe('db:1');
    await expect(service.findAll()).resolves.toEqual([
      {
        name: 'db:1.2',
        sizeBytes: 1024,
        downloadedAt: expect.any(Date),
        containers: [],
      },
      {
        name: 'db:1',
        sizeBytes: 1024,
        downloadedAt: null,
        containers: ['shop-db'],
      },
    ]);
  });

  it('forgets an image that was removed, even if it comes back', async () => {
    await download('db:1.2', 'ours');
    await install(has());
    await expect(service.findAll()).resolves.toEqual([]);
    await install(has({ Id: 'ours', RepoTags: ['docker.io/library/db:1.2'] }));
    await expect(service.findAll()).resolves.toMatchObject([
      { downloadedAt: null },
    ]);
  });

  it('does not take an image that replaced its own as its own', async () => {
    await download('db:1.2', 'ours');
    await install(
      has({ Id: 'theirs', RepoTags: ['docker.io/library/db:1.2'] }),
    );
    await expect(service.findAll()).resolves.toMatchObject([
      { downloadedAt: null },
    ]);
    await download('db:1.2', 'again');
    await install(has({ Id: 'again', RepoTags: ['docker.io/library/db:1.2'] }));
    await expect(service.findAll()).resolves.toMatchObject([
      { downloadedAt: expect.any(Date) },
    ]);
  });

  it('still tests when the download can not be recorded', async () => {
    const error = jest
      .spyOn(service['logger'], 'error')
      .mockReturnValue(undefined);
    await install('"image inspect"*) exit 1 ;;');
    await expect(service.get(['db:1.2'], signal)).resolves.toBe('db:1.2');
    expect(error).toHaveBeenCalled();
  });

  it('lists none, or says that Podman does not answer', async () => {
    await install('"image ls"*) ;;');
    await expect(service.findAll()).resolves.toEqual([]);
    await install("*) echo 'Cannot connect' >&2; exit 1 ;;");
    await expect(service.findAll()).rejects.toMatchObject({
      code: 'E0210',
      message: 'Podman does not answer: Cannot connect',
    });
  });
});
