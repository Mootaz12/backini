import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { DaemonClient } from '../../client';
import { BackupStatus } from '../../index';
import { findUpdate, installUpdate } from '../index';

const daemon = new DaemonClient(() => ({ url: 'https://daemon/api' }));
const url =
  'https://github.com/Mootaz12/backini/releases/download/v0.10.0/backini_0.10.0_amd64.deb';
const sha256 = createHash('sha256').update('package').digest('hex');
const update = { version: '0.10.0', url, sha256 };

const release = (browser_download_url = url) => ({
  tag_name: 'v0.10.0',
  assets: [
    {
      name: 'backini_0.10.0_amd64.deb',
      browser_download_url,
      digest: `sha256:${sha256}`,
    },
  ],
});

const github = (body: unknown) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(body));

/** The daemon, then the download. */
const answer = (file: string, ...backups: object[][]) =>
  jest.spyOn(globalThis, 'fetch').mockImplementation((target) => {
    if (target === url) return Promise.resolve(new Response(file));
    return Promise.resolve(Response.json(backups.shift() ?? []));
  });

afterEach(() => {
  jest.restoreAllMocks();
});

describe('findUpdate', () => {
  it.each([
    ['0.9.1', true],
    ['0.10.0', false],
    ['0.11.0', false],
    ['1.0.0', false],
  ])('from %s: %s', async (current, isFound) => {
    github(release());
    expect(await findUpdate(current)).toEqual(isFound ? update : undefined);
  });

  it('does not ask for what runs from the code', async () => {
    const fetchMock = github(release());
    expect(await findUpdate('dev')).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a file from elsewhere', async () => {
    github(release('https://evil.test/a.deb'));
    await expect(findUpdate('0.9.0')).rejects.toThrow();
  });
});

describe('installUpdate', () => {
  it('installs the file it checked, then removes it', async () => {
    answer('package');
    let path = '';
    await installUpdate(update, daemon, (command) => {
      path = command.at(-2)!;
      expect(command.at(-1)).toBe(sha256);
      expect(readFileSync(path, 'utf8')).toBe('package');
      return Promise.resolve();
    });
    expect(path).toMatch(/\.deb$/);
    expect(existsSync(path)).toBe(false);
  });

  it('checks its own copy as root, whatever became of the file', async () => {
    const bin = mkdtempSync(join(tmpdir(), 'bin-'));
    writeFileSync(join(bin, 'apt-get'), '#!/bin/sh\ncat "$5"\n', {
      mode: 0o755,
    });
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}` };
    const run = ([file, ...args]: string[]) =>
      execFileSync(file, args, { env, encoding: 'utf8', stdio: 'pipe' });
    let output = '';
    answer('package');
    await installUpdate(update, daemon, (command) => {
      output = run(command);
      writeFileSync(command.at(-2)!, 'swapped');
      expect(() => run(command)).toThrow('was changed');
      return Promise.resolve();
    });
    expect(output).toBe('package');
    rmSync(bin, { recursive: true });
  });

  it('refuses a damaged file', async () => {
    answer('other');
    const run = jest.fn<() => Promise<void>>();
    await expect(installUpdate(update, daemon, run)).rejects.toThrow('damaged');
    expect(run).not.toHaveBeenCalled();
  });

  it('waits for a backup, also one started meanwhile', async () => {
    const running = [{ status: BackupStatus.Running }];
    const run = jest.fn<() => Promise<void>>();
    for (const backups of [[running], [[], running]]) {
      answer('package', ...backups);
      await expect(installUpdate(update, daemon, run)).rejects.toThrow(
        'is running',
      );
    }
    expect(run).not.toHaveBeenCalled();
  });
});
