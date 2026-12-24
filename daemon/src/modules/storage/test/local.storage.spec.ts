import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import {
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
import { text } from 'node:stream/consumers';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { ERRORS } from '@backup-manager/shared';
import { LocalStorage } from '@storage/adapters/local.storage';

async function* content(text: string, error?: Error) {
  yield await Promise.resolve(Buffer.from(text));
  if (error) throw error;
}

describe('LocalStorage', () => {
  let root: string;
  let folder: string;
  let storage: LocalStorage;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'storage-'));
    folder = join(root, 'backups');
    storage = new LocalStorage({ folder });
  });

  afterEach(() => rm(root, { recursive: true }));

  it('saves a file that only its owner can read', async () => {
    const file = await storage.save('a.sql', content('héllo'), null);
    expect(file).toEqual({ location: join(folder, 'a.sql'), sizeBytes: 6 });
    await expect(readFile(file.location, 'utf8')).resolves.toBe('héllo');
    expect((await stat(file.location)).mode & 0o777).toBe(0o600);
    expect((await stat(folder)).mode & 0o777).toBe(0o700);
  });

  it('reads a file back', async () => {
    const { location } = await storage.save('a.sql', content('héllo'), null);
    await expect(text(storage.open(location))).resolves.toBe('héllo');
  });

  it('never replaces a file of the same name', async () => {
    const files = await Promise.all(
      ['one', 'two', 'three'].map((text) =>
        storage.save('a.sql', content(text), null),
      ),
    );
    expect(files.map(({ location }) => location).sort()).toEqual(
      ['a.sql', 'a_2.sql', 'a_3.sql'].map((name) => join(folder, name)),
    );
    const texts = files.map(({ location }) => readFile(location, 'utf8'));
    await expect(Promise.all(texts)).resolves.toEqual(['one', 'two', 'three']);
  });

  it('leaves nothing when the content fails', async () => {
    const saved = storage.save(
      'a.sql',
      content('half', new Error('lost')),
      null,
    );
    await expect(saved).rejects.toThrow('lost');
    await expect(readdir(folder)).resolves.toEqual([]);
  });

  it('removes a file, even one already gone', async () => {
    const { location } = await storage.save('a.sql', content('one'), null);
    await storage.remove(location);
    await storage.remove(location);
    await expect(readdir(folder)).resolves.toEqual([]);
  });

  it('does not take an unplugged disk for a removed file', async () => {
    await expect(
      storage.remove(join(root, 'none', 'a.sql')),
    ).rejects.toMatchObject({ code: ERRORS.Backup.FOLDER_UNAVAILABLE.code });
  });

  it('replaces the ":" on a disk that refuses it', async () => {
    const { renameSync } = fs;
    const rename = jest.spyOn(fs, 'renameSync');
    rename.mockImplementation((from, to) => {
      if (String(to).includes(':')) {
        throw Object.assign(new Error('EINVAL'), { code: 'EINVAL' });
      }
      renameSync(from, to);
    });
    try {
      for (const name of ['a_10-30.sql', 'a_10-30_2.sql']) {
        const file = await storage.save('a_10:30.sql', content('one'), null);
        expect(file.location).toBe(join(folder, name));
      }
    } finally {
      rename.mockRestore();
    }
  });

  it('clears only what an interrupted save left', async () => {
    await storage.save('a.sql', content('one'), null);
    await writeFile(join(folder, `.${randomUUID()}.partial`), 'half');
    await writeFile(join(folder, '.film.partial'), 'not ours');
    await storage.removeUnfinished(null);
    await expect(readdir(folder)).resolves.toEqual(['.film.partial', 'a.sql']);
  });

  it('saves in a chosen folder', async () => {
    const { location } = await storage.save('a.sql', content('one'), root);
    expect(location).toBe(join(root, 'a.sql'));
    await expect(readdir(root)).resolves.toEqual(['a.sql']);
  });

  it('never creates a chosen folder', async () => {
    const missing = join(root, 'none');
    await expect(
      storage.save('a.sql', content('one'), missing),
    ).rejects.toMatchObject({ code: ERRORS.Backup.FOLDER_UNAVAILABLE.code });
    await expect(readdir(root)).resolves.toEqual([]);
  });

  it('refuses a relative path, a file and a read-only folder', async () => {
    const file = join(root, 'file');
    await writeFile(file, '');
    const locked = join(root, 'locked');
    await mkdir(locked, { mode: 0o500 });
    const { FOLDER_PATH_INCOMPLETE, FOLDER_UNAVAILABLE } = ERRORS.Backup;
    for (const [path, { code }] of [
      ['backups', FOLDER_PATH_INCOMPLETE],
      ['~/backups', FOLDER_PATH_INCOMPLETE],
      [file, FOLDER_UNAVAILABLE],
      [locked, FOLDER_UNAVAILABLE],
    ] as const) {
      await expect(storage.checkFolder(path)).rejects.toMatchObject({ code });
    }
    await expect(storage.checkFolder(root)).resolves.toBeUndefined();
  });
});
