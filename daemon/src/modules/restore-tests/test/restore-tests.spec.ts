import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  BackupFormat,
  DatabaseEngine,
  ERRORS,
  RestoreTestStatus,
  SslMode,
} from '@backini/shared';
import type {
  ConnectionsService,
  ConnectionTarget,
  LocalRestore,
} from '@connections';
import type { TestServer } from '@containers';
import { PodmanService } from '@containers/services/podman.service';
import type { ImagesService } from '@containers/services/images.service';
import { RestoreTestsService } from '@restore-tests/services/restore-tests.service';
import type { RestoreTest } from '@restore-tests/types/restore-test.types';

const { Passed, Failed, Skipped } = RestoreTestStatus;
const target: ConnectionTarget = {
  engine: DatabaseEngine.Postgres,
  host: 'db',
  port: 5432,
  databaseName: 'shop',
  username: 'postgres',
  password: null,
  sslMode: SslMode.Disable,
};
const server: TestServer = {
  images: ['db:1.2-small', 'db:1.2', 'db:1-small', 'db:1'],
  fullImages: ['db:1.2', 'db:1'],
  fullImageNeeded: /collation/,
  environment: { MODE: 'test' },
  user: 'postgres',
  args: ['--fast'],
  isReady: ['is-ready'],
  prepare: { command: ['prepare'], input: 'roles' },
  restore: {
    [BackupFormat.Sql]: ['restore-sql'],
    [BackupFormat.Compressed]: ['restore-bak'],
  },
  notComparable: /extension|collation/,
};

describe('RestoreTestsService', () => {
  const { PATH } = process.env;
  const { signal } = new AbortController();
  const describeRestore = jest.fn<ConnectionsService['describeRestore']>();
  let folder: string;
  let service: RestoreTestsService;

  /** A `podman` that notes its calls, then runs this. */
  const install = async (script = '') => {
    const path = join(folder, 'podman');
    const note = `echo "$*" >> "${folder}/calls"`;
    await writeFile(path, `#!/bin/sh\n${note}\n${script}\ncat > /dev/null\n`);
    await chmod(path, 0o755);
  };

  const calls = async () =>
    (await readFile(join(folder, 'calls'), 'utf8')).trim().split('\n');

  const test = (changes: Partial<RestoreTest> = {}): RestoreTest => ({
    backupId: '1',
    target,
    format: BackupFormat.Sql,
    open: () => Readable.from(['data']),
    ...changes,
  });

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'restore-tests-'));
    process.env.PATH = `${folder}:${PATH}`;
    describeRestore.mockReset().mockResolvedValue(server);
    const podman = new PodmanService();
    const images = {
      get: async (names: string[], stop: AbortSignal) =>
        (await podman.pull(names, stop)).name,
    };
    service = new RestoreTestsService(
      { describeRestore } as unknown as ConnectionsService,
      podman,
      images as ImagesService,
    );
    jest.spyOn(service['logger'], 'warn').mockReturnValue(undefined);
  });

  afterEach(async () => {
    process.env.PATH = PATH;
    await rm(folder, { recursive: true });
  });

  describe('without a server', () => {
    const restore = jest.fn<LocalRestore['restore']>();

    beforeEach(() => {
      restore.mockReset();
      describeRestore.mockResolvedValue({ restore, notComparable: /module/ });
    });

    it('restores without Podman, and says in what', async () => {
      restore.mockResolvedValue('SQLite 3.54.1');
      await expect(service.run(test(), signal)).resolves.toEqual({
        restoreTest: Passed,
        restoreTestNote: 'SQLite 3.54.1',
        restoreTestImages: null,
      });
    });

    it.each([
      ['malformed', Failed],
      ['no such module', Skipped],
    ])('says that it is %s', async (message, restoreTest) => {
      restore.mockRejectedValue(new Error(message));
      await expect(service.run(test(), signal)).resolves.toEqual({
        restoreTest,
        restoreTestNote: message,
        restoreTestImages: null,
      });
    });
  });

  it('restores in a server without network, then removes it', async () => {
    await install(
      `case "$*" in *restore-sql*) cat > "${folder}/input" ;; esac`,
    );
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Passed,
      restoreTestNote: 'db:1.2-small',
    });
    const name = 'backini-restore-1';
    expect(await calls()).toEqual([
      'image inspect docker.io/library/db:1.2-small',
      `run -d --name ${name} --pull=never --network=none --security-opt no-new-privileges --cap-drop=all --cap-add=CHOWN,DAC_OVERRIDE,SETGID,SETUID --shm-size 1g --env MODE=test docker.io/library/db:1.2-small --fast`,
      `exec -i --user postgres ${name} is-ready`,
      `exec -i --user postgres ${name} prepare`,
      `exec -i --user postgres ${name} restore-sql`,
      `rm --force --volumes ${name}`,
    ]);
    await expect(readFile(join(folder, 'input'), 'utf8')).resolves.toBe('data');
  });

  it('takes the major version when the exact one does not exist', async () => {
    await install(
      'case "$*" in "image inspect"*|"pull --quiet docker.io/library/db:1.2"*) exit 1 ;; esac',
    );
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Passed,
      restoreTestNote: 'db:1-small',
    });
  });

  it.each([
    ['ERROR: broken', Failed],
    ['ERROR: extension "postgis" is not available', Skipped],
  ])('says why it does not restore: %s', async (message, restoreTest) => {
    await install(
      `case "$*" in *restore-bak*) echo '${message}' >&2; exit 3 ;; esac`,
    );
    const format = BackupFormat.Compressed;
    await expect(service.run(test({ format }), signal)).resolves.toMatchObject({
      restoreTest,
      restoreTestNote: message,
    });
    expect((await calls()).at(-1)).toMatch(/^rm /);
  });

  describe('when the backup needs the full image', () => {
    const message = 'ERROR: collation "en_US" does not exist';

    /** Only this image can restore it. */
    const installFull = (image: string) =>
      install(`case "$*" in
  run*" docker.io/library/${image} "*) touch "${folder}/full" ;;
  *restore-sql*) test -f "${folder}/full" || { echo '${message}' >&2; exit 3; } ;;
esac`);

    const started = async () =>
      (await calls())
        .map((call) => /^run .* docker\.io\/library\/(db:\S+)/.exec(call)?.[1])
        .filter(Boolean);

    it('restores it again there, from the start of the file', async () => {
      await installFull('db:1.2');
      const open = jest.fn(() => Readable.from(['data']));
      await expect(service.run(test({ open }), signal)).resolves.toMatchObject({
        restoreTest: Passed,
        restoreTestNote: 'db:1.2',
      });
      expect(await started()).toEqual(['db:1.2-small', 'db:1.2']);
      expect(open).toHaveBeenCalledTimes(2);
      const removed = (await calls()).filter((call) => call.startsWith('rm '));
      expect(removed).toHaveLength(2);
    });

    it('starts with it the next times, until the version changes', async () => {
      await installFull('db:1.2');
      await service.run(test({ lastImage: 'db:1.2' }), signal);
      expect(await started()).toEqual(['db:1.2']);
      await service.run(test({ lastImage: 'db:1.1' }), signal);
      expect((await started())[1]).toBe('db:1.2-small');
    });

    it('is skipped when it does not help either', async () => {
      await installFull('none');
      await expect(service.run(test(), signal)).resolves.toMatchObject({
        restoreTest: Skipped,
        restoreTestNote: message,
        restoreTestImages: ['db:1.2-small', 'db:1.2'],
      });
      expect(await started()).toEqual(['db:1.2-small', 'db:1.2']);
    });
  });

  it('fails when the file can not be read to its end', async () => {
    await install();
    const open = () =>
      Readable.from(
        (async function* () {
          yield await Promise.resolve('half');
          throw new Error('Unreadable file');
        })(),
      );
    await expect(service.run(test({ open }), signal)).resolves.toMatchObject({
      restoreTest: Failed,
      restoreTestNote: 'Unreadable file',
    });
  });

  it.each([
    ['image inspect*|pull*', 'Cannot set up namespace'],
    ['run*', 'No space left'],
    ['*prepare*', 'No roles'],
  ])('is skipped when the server does not start: %s', async (step, message) => {
    await install(
      `case "$*" in ${step.replaceAll(' ', '" "')}) echo '${message}' >&2; exit 1 ;; esac`,
    );
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Skipped,
      restoreTestNote: message,
    });
  });

  it('is skipped without Podman, or when the database is away', async () => {
    process.env.PATH = folder;
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Skipped,
      restoreTestNote: ERRORS.Backup.PODMAN_MISSING.langs.en,
    });
    describeRestore.mockRejectedValueOnce(new Error('Away'));
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Skipped,
      restoreTestNote: 'Away',
    });
  });

  it.each([
    'Error: no container with name or ID "x" found: no such container',
    'Error: can only create exec sessions on running containers: container state improper',
    'Error: container has already been removed',
  ])('is skipped when its server is lost: %s', async (message) => {
    await install(
      `case "$*" in *restore-sql*) echo '${message}' >&2; exit 1 ;; esac`,
    );
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Skipped,
      restoreTestNote: message,
      restoreTestImages: ['db:1.2-small'],
    });
  });

  it('is skipped when it is killed without a word', async () => {
    await install('case "$*" in *restore-sql*) exit 137 ;; esac');
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Skipped,
      restoreTestNote: 'podman exec was killed (exit 137)',
    });
  });

  it('knows the reason of a long message, and keeps both its ends', async () => {
    await install(
      `case "$*" in *restore-sql*) (echo 'No extension'; seq 5000; echo end) >&2; exit 1 ;; esac`,
    );
    const result = await service.run(test(), signal);
    expect(result.restoreTest).toBe(Skipped);
    expect(result.restoreTestNote).toMatch(/^No extension\n1\n[^]*…[^]*\nend$/);
    expect(result.restoreTestNote.length).toBeLessThan(1010);
  });

  it('finds the servers that are left, none without Podman', async () => {
    await install(
      'case "$*" in "ps "*) printf "backini-restore-7\\nbackini-restore-8\\n" ;; esac',
    );
    await expect(service.findServers()).resolves.toEqual(['7', '8']);
    process.env.PATH = folder;
    await rm(join(folder, 'podman'));
    await expect(service.findServers()).resolves.toEqual([]);
  });

  it('gives up a test that never ends', async () => {
    await install('case "$*" in *restore-sql*) exec sleep 60 ;; esac');
    const spy = jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const limit = new AbortController();
      setTimeout(() => limit.abort(), 500);
      return limit.signal;
    });
    await expect(service.run(test(), signal)).resolves.toMatchObject({
      restoreTest: Skipped,
      restoreTestNote: ERRORS.Backup.TEST_TOO_LONG.langs.en,
    });
    spy.mockRestore();
    expect((await calls()).at(-1)).toMatch(/^rm /);
  });

  it('stops with the daemon, and still removes the server', async () => {
    await install('case "$*" in *restore-sql*) exec sleep 60 ;; esac');
    const stop = new AbortController();
    const result = service.run(test(), stop.signal);
    const waiting = service.run(test({ backupId: '2' }), stop.signal);
    while (!(await calls().catch(() => [])).at(-1)?.includes('restore-sql')) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    stop.abort();
    const interrupted = {
      restoreTest: Skipped,
      restoreTestNote: ERRORS.Backup.TEST_INTERRUPTED.langs.en,
    };
    await expect(result).resolves.toMatchObject(interrupted);
    await expect(waiting).resolves.toMatchObject(interrupted);
    expect((await calls()).at(-1)).toBe(
      'rm --force --volumes backini-restore-1',
    );
  });
});
