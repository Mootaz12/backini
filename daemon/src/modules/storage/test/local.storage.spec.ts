import {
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
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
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
    const file = await storage.save('a.sql', content('héllo'));
    expect(file).toEqual({ location: join(folder, 'a.sql'), sizeBytes: 6 });
    await expect(readFile(file.location, 'utf8')).resolves.toBe('héllo');
    expect((await stat(file.location)).mode & 0o777).toBe(0o600);
    expect((await stat(folder)).mode & 0o777).toBe(0o700);
  });

  it('reads a file back', async () => {
    const { location } = await storage.save('a.sql', content('héllo'));
    await expect(text(storage.open(location))).resolves.toBe('héllo');
  });

  it('never replaces a file of the same name', async () => {
    const files = await Promise.all(
      ['one', 'two', 'three'].map((text) =>
        storage.save('a.sql', content(text)),
      ),
    );
    expect(files.map(({ location }) => location).sort()).toEqual(
      ['a.sql', 'a_2.sql', 'a_3.sql'].map((name) => join(folder, name)),
    );
    const texts = files.map(({ location }) => readFile(location, 'utf8'));
    await expect(Promise.all(texts)).resolves.toEqual(['one', 'two', 'three']);
  });

  it('leaves nothing when the content fails', async () => {
    const saved = storage.save('a.sql', content('half', new Error('lost')));
    await expect(saved).rejects.toThrow('lost');
    await expect(readdir(folder)).resolves.toEqual([]);
  });

  it('deletes a file, even one already gone', async () => {
    const { location } = await storage.save('a.sql', content('one'));
    await storage.delete(location);
    await storage.delete(location);
    await expect(readdir(folder)).resolves.toEqual([]);
  });

  it('clears only what an interrupted save left', async () => {
    await storage.save('a.sql', content('one'));
    await writeFile(join(folder, '.1234.partial'), 'half');
    await storage.deleteUnfinished();
    await expect(readdir(folder)).resolves.toEqual(['a.sql']);
  });
});
