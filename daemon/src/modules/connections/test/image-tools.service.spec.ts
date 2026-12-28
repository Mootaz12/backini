import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
import { ERRORS } from '@backini/shared';
import { type ImagesService, PodmanService } from '@containers';
import { IMAGE_DOWNLOAD_TIMEOUT_MS } from '@connections/constants/tools.constants';
import { ImageToolsService } from '@connections/services/image-tools.service';

const { Backup } = ERRORS;

const tool = {
  images: ['db:1.2'],
  login: 'password=p@ss',
  script: 'dump "$@"',
  args: ['--', 'shop'],
  noise: /^dump: /gm,
};

describe('ImageToolsService', () => {
  const { PATH } = process.env;
  const { signal } = new AbortController();
  let folder: string;
  let service: ImageToolsService;

  /** A `podman` that notes its calls, and runs this for `run`. */
  const install = async (script: string) => {
    const path = join(folder, 'podman');
    await writeFile(
      path,
      `#!/bin/sh\necho "$*" >>'${folder}/calls'
case "$1" in run) cat >'${folder}/input'; ${script} ;; esac\n`,
    );
    await chmod(path, 0o755);
  };

  const calls = () => readFile(join(folder, 'calls'), 'utf8');

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'image-tools-'));
    process.env.PATH = `${folder}:${PATH}`;
    const images = { get: (names: string[]) => Promise.resolve(names[0]) };
    service = new ImageToolsService(
      images as unknown as ImagesService,
      new PodmanService(),
    );
  });

  afterEach(async () => {
    process.env.PATH = PATH;
    await rm(folder, { recursive: true });
  });

  it('gives the backup without its end mark, the login out of sight', async () => {
    await install("printf 'one\\ntwo\\nbackini: complete\\n'");
    await expect(text(service.run(tool, signal))).resolves.toBe('one\ntwo');
    expect(await calls()).not.toContain('p@ss');
    expect(await calls()).toContain('-- shop');
    await expect(readFile(join(folder, 'input'), 'utf8')).resolves.toBe(
      tool.login,
    );
  });

  it('fails when the end is missing, even if the tool says it is fine', async () => {
    await install("printf 'one\\ntwo'");
    await expect(text(service.run(tool, signal))).rejects.toThrow(
      'The end of the backup is missing',
    );
  });

  it('says what the tool complained about, and removes its container', async () => {
    await install('echo half; echo "dump: no right" >&2; exit 2');
    await expect(text(service.run(tool, signal))).rejects.toThrow(
      `${Backup.TOOL_FAILED.langs.en}: no right`,
    );
    expect(await calls()).toMatch(/rm --force --volumes backini-dump-\w{8}-/);
  });

  it('gives up on a stuck download that nobody can stop', async () => {
    const limit = new AbortController();
    const timeout = jest.spyOn(AbortSignal, 'timeout');
    timeout.mockReturnValue(limit.signal);
    const images = {
      get: (_: string[], given: AbortSignal) =>
        new Promise((_resolve, reject) =>
          given.addEventListener('abort', () => reject(given.reason as Error)),
        ),
    };
    service = new ImageToolsService(
      images as unknown as ImagesService,
      new PodmanService(),
    );
    const provided = service.provide(tool.images);
    limit.abort(new Error('Too long'));
    await expect(provided).rejects.toThrow(Backup.TOOL_MISSING.langs.en);
    expect(timeout).toHaveBeenCalledWith(IMAGE_DOWNLOAD_TIMEOUT_MS);
    timeout.mockRestore();
  });

  it('stops a tool that says nothing', async () => {
    await install('exec sleep 60');
    await expect(text(service.run(tool, signal, 300))).rejects.toMatchObject({
      code: Backup.STALLED.code,
    });
  });
});
