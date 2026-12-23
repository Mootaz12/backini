import {
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import dayjs from 'dayjs';
import { PostgresRepository } from '@connections/services/postgres-repository.service';

const { signal } = new AbortController();

describe('PostgresRepository', () => {
  const { PATH } = process.env;
  const repository = new PostgresRepository();
  let folder: string;
  let root: string;

  const command = async (name: string, script: string) => {
    const path = join(folder, 'bin', name);
    await writeFile(path, `#!/bin/sh\n${script}\n`);
    await chmod(path, 0o755);
  };

  /** Packages whose pg_dump runs this. */
  const pack = (pgDump: string) =>
    command(
      'dpkg-deb',
      `lib="$3/usr/lib"
mkdir -p "$lib/postgresql/11/bin" "$lib/x86_64-linux-gnu"
touch "$lib/x86_64-linux-gnu/libpq.so.5"
printf '#!/bin/sh\\n${pgDump}\\n' > "$lib/postgresql/11/bin/pg_dump"
chmod +x "$lib/postgresql/11/bin/pg_dump"
touch -d 2020-01-01 "$3"`,
    );

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'pg-repository-'));
    root = join(folder, 'tools');
    await mkdir(join(folder, 'bin'));
    process.env.PATH = `${join(folder, 'bin')}:${PATH}`;
    await command(
      'apt-get',
      'case "$*" in *download*) touch client.deb ;; esac',
    );
    await command('apt-cache', 'echo "postgresql-client-11 | 11.22 | x"');
    await pack('echo 11');
  });

  afterEach(async () => {
    process.env.PATH = PATH;
    await rm(folder, { recursive: true });
  });

  it('takes the closest newer version, dated today', async () => {
    await expect(repository.download(10, root, signal)).resolves.toBe(11);
    await expect(readdir(root)).resolves.toEqual(['11']);
    const { mtime } = await stat(join(root, '11'));
    expect(dayjs().diff(mtime, 'minute')).toBe(0);
  });

  it('replaces an older download, or keeps it when that fails', async () => {
    await repository.download(11, root, signal);
    await pack('echo newer');
    await repository.download(11, root, signal);
    const path = join(root, '11/usr/lib/postgresql/11/bin/pg_dump');
    await expect(readFile(path, 'utf8')).resolves.toContain('newer');
    await command('apt-get', 'echo "E: No internet" >&2; exit 100');
    await expect(repository.download(11, root, signal)).rejects.toThrow(
      'No internet',
    );
    await expect(readFile(path, 'utf8')).resolves.toContain('newer');
    await expect(readdir(root)).resolves.toEqual(['11']);
  });

  it('names the library that the computer lacks', async () => {
    await pack(
      'echo "error while loading shared libraries: libldap.so.2: no" >&2; exit 127',
    );
    await expect(repository.download(11, root, signal)).rejects.toThrow(
      'this computer lacks libldap.so.2',
    );
    await expect(readdir(root)).resolves.toEqual([]);
  });

  it('says when the computer has no apt', async () => {
    process.env.PATH = root;
    await expect(repository.download(11, root, signal)).rejects.toThrow(
      'only for Debian and Ubuntu',
    );
  });
});
