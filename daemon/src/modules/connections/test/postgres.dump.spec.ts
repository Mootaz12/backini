import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import {
  type BackupFileFormat,
  BackupFormat,
  DatabaseEngine,
  ERRORS,
  SslMode,
} from '@backup-manager/shared';
import { dumpPostgres } from '@connections/connectors/postgres.dump';

const { Backup } = ERRORS;

const target = {
  engine: DatabaseEngine.Postgres,
  host: 'db',
  port: 5433,
  databaseName: 'shop',
  username: 'admin',
  password: 'p@ss',
  sslMode: SslMode.Require,
};

const tool = { major: 17, path: 'pg_dump' };

describe('dumpPostgres', () => {
  const { PATH } = process.env;
  let folder: string;

  /** Puts a pg_dump that runs `script` first on the path. */
  const install = async (script: string) => {
    const path = join(folder, 'pg_dump');
    await writeFile(path, `#!/bin/sh\n${script}\n`);
    await chmod(path, 0o755);
    process.env.PATH = `${folder}:${PATH}`;
  };

  const dump = (format: BackupFileFormat = BackupFormat.Sql) =>
    text(dumpPostgres(target, format, tool));

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'pg-dump-'));
  });

  afterEach(async () => {
    process.env.PATH = PATH;
    await rm(folder, { recursive: true });
  });

  it('gives the connection to pg_dump, the password out of sight', async () => {
    await install('echo "$@"; env');
    const output = await text(
      dumpPostgres(target, BackupFormat.Compressed, {
        ...tool,
        libraries: '/tools/lib',
      }),
    );
    const [args] = output.split('\n');
    expect(args).toContain('--format=custom');
    expect(args).not.toContain('p@ss');
    for (const setting of [
      'PGHOST=db',
      'PGPORT=5433',
      'PGDATABASE=shop',
      'PGUSER=admin',
      'PGPASSWORD=p@ss',
      'PGSSLMODE=require',
      'LD_LIBRARY_PATH=/tools/lib',
    ]) {
      expect(output).toContain(`${setting}\n`);
    }
  });

  it('fails after a partial answer', async () => {
    await install('echo half; echo "pg_dump: error: lost it" >&2; exit 1');
    await expect(dump()).rejects.toMatchObject({
      code: Backup.TOOL_FAILED.code,
      message: `${Backup.TOOL_FAILED.langs.en}: lost it`,
    });
  });

  it('keeps the end of long messages', async () => {
    await install(
      'yes "pg_dump: warning" | head -n 500 >&2; echo "pg_dump: error: lost it" >&2; exit 1',
    );
    await expect(dump()).rejects.toThrow(/lost it$/);
  });

  it('stops a dump when the server goes silent', async () => {
    await install('echo half; exec sleep 60');
    const content = dumpPostgres(
      target,
      BackupFormat.Sql,
      tool,
      undefined,
      300,
    );
    await expect(text(content)).rejects.toMatchObject({
      code: Backup.STALLED.code,
      message: `${Backup.STALLED.langs.en}: 300 ms`,
    });
  });

  it('counts only the silence of the server, not a slow disk', async () => {
    await install('echo one; sleep 0.1; echo two');
    let output = '';
    for await (const chunk of dumpPostgres(
      target,
      BackupFormat.Sql,
      tool,
      undefined,
      400,
    )) {
      output += chunk.toString();
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
    expect(output).toBe('one\ntwo\n');
  });

  it('stops on the signal', async () => {
    await install('echo half; exec sleep 60');
    const signal = AbortSignal.timeout(200);
    const content = dumpPostgres(target, BackupFormat.Sql, tool, signal);
    await expect(text(content)).rejects.toMatchObject({
      code: Backup.TOOL_FAILED.code,
    });
  });

  it('says when pg_dump is missing', async () => {
    process.env.PATH = folder;
    await expect(dump()).rejects.toMatchObject({
      code: Backup.TOOL_MISSING.code,
    });
  });

  it('stops pg_dump when nobody reads any more', async () => {
    await install('echo $$; exec sleep 60');
    let pid = 0;
    for await (const chunk of dumpPostgres(target, BackupFormat.Sql, tool)) {
      pid = Number(chunk.toString());
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(() => process.kill(pid, 0)).toThrow('ESRCH');
  });
});
