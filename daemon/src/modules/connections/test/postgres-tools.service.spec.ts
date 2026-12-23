import { chmod, mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import dayjs from 'dayjs';
import { ERRORS } from '@backup-manager/shared';
import { OLDEST_PG_DUMP } from '@connections/constants/postgres-tools.constants';
import type { PostgresRepository } from '@connections/services/postgres-repository.service';
import { PostgresToolsService } from '@connections/services/postgres-tools.service';

describe('PostgresToolsService', () => {
  const { PATH } = process.env;
  let folder: string;
  let service: PostgresToolsService;
  const download = jest.fn<PostgresRepository['download']>();

  // Versions no computer has: the system's own are found too.
  const add = async (major: number) => {
    const files = join(folder, 'postgres', String(major), 'usr/lib');
    for (const path of [
      `postgresql/${major}/bin/pg_dump`,
      'x86_64-linux-gnu/libpq.so.5',
    ]) {
      await mkdir(dirname(join(files, path)), { recursive: true });
      await writeFile(join(files, path), '');
    }
    return major;
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    folder = await mkdtemp(join(tmpdir(), 'pg-tools-'));
    service = new PostgresToolsService({ folder }, {
      download,
    } as unknown as PostgresRepository);
    for (const method of ['log', 'warn'] as const) {
      jest.spyOn(service['logger'], method).mockReturnValue(undefined);
    }
  });

  afterEach(async () => {
    process.env.PATH = PATH;
    await rm(folder, { recursive: true });
  });

  it('downloads the version of the server, once', async () => {
    await add(92);
    download.mockImplementation((major) => add(major));
    const [first, second] = await Promise.all([
      service.provide(91),
      service.provide(91),
    ]);
    expect(first).toEqual({
      major: 91,
      path: join(folder, 'postgres/91/usr/lib/postgresql/91/bin/pg_dump'),
      libraries: join(folder, 'postgres/91/usr/lib/x86_64-linux-gnu'),
    });
    expect(second).toEqual(first);
    expect(download).toHaveBeenCalledTimes(1);
  });

  it('uses the oldest there is for the servers before it', async () => {
    await add(OLDEST_PG_DUMP);
    await expect(service.provide(9)).resolves.toMatchObject({
      major: OLDEST_PG_DUMP,
    });
    expect(download).not.toHaveBeenCalled();
  });

  it('falls back on the closest newer one', async () => {
    for (const major of [90, 95, 93]) await add(major);
    download.mockRejectedValue(new Error('offline'));
    await expect(service.provide(91)).resolves.toMatchObject({ major: 93 });
  });

  it('downloads what stands in for a missing version only once', async () => {
    download.mockImplementation(() => add(93));
    await expect(service.provide(91)).resolves.toMatchObject({ major: 93 });
    await expect(service.provide(91)).resolves.toMatchObject({ major: 93 });
    expect(download).toHaveBeenCalledTimes(1);
  });

  it('updates an old download without keeping the backup waiting', async () => {
    await add(91);
    await service.provide(91);
    expect(download).not.toHaveBeenCalled();
    const old = dayjs().subtract(31, 'day').toDate();
    await utimes(join(folder, 'postgres/91'), old, old);
    download.mockRejectedValue(new Error('offline'));
    for (let time = 0; time < 2; time++) {
      await expect(service.provide(91)).resolves.toMatchObject({ major: 91 });
    }
    await service['lastDownload'];
    expect(download).toHaveBeenCalledTimes(1);
  });

  it('says why there is none, then tries again', async () => {
    await add(90);
    download.mockRejectedValueOnce(new Error('offline'));
    await expect(service.provide(91)).rejects.toMatchObject({
      code: ERRORS.Backup.TOOL_MISSING.code,
      message: `${ERRORS.Backup.TOOL_MISSING.langs.en}: pg_dump 91 (offline)`,
    });
    download.mockImplementation((major) => add(major));
    await expect(service.provide(91)).resolves.toMatchObject({ major: 91 });
  });

  it('finds the one on the path', async () => {
    const path = join(folder, 'pg_dump');
    await writeFile(path, '#!/bin/sh\necho "pg_dump (PostgreSQL) 94.1"\n');
    await chmod(path, 0o755);
    process.env.PATH = `${folder}:${PATH}`;
    await expect(service.provide(94)).resolves.toEqual({
      major: 94,
      path: 'pg_dump',
    });
  });

  it('does not keep a stopped backup waiting', async () => {
    download.mockReturnValue(new Promise(() => undefined));
    await expect(
      service.provide(91, AbortSignal.timeout(50)),
    ).rejects.toMatchObject({ name: 'TimeoutError' });
  });
});
