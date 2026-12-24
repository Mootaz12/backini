import { spawnSync } from 'node:child_process';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { toTestServer } from '@connections/connectors/postgres.test-server';

const locale = { datcollate: 'en_US.utf8', datctype: 'en_US.utf8' };
const details = { version: '17', encoding: 'UTF8', roles: [], locale };

describe('toTestServer', () => {
  it.each([
    ['17.12 (Debian 17.12-1.pgdg13+1)', '17.12', '17'],
    ['9.6.24', '9.6.24', '9.6'],
    ['19beta1', '19beta1', '19'],
  ])('takes the image of %s', (version, exact, major) => {
    const server = toTestServer({ ...details, version });
    expect(server.images).toEqual([
      `postgres:${exact}-alpine`,
      `postgres:${exact}`,
      `postgres:${major}-alpine`,
      `postgres:${major}`,
    ]);
    expect(server.fullImages).toEqual([
      `postgres:${exact}`,
      `postgres:${major}`,
    ]);
  });

  it.each([
    ['DETAIL:  Tablespace "fast" does not exist.', true],
    ['ERROR:  extension "postgis" is not available', true],
    ['ERROR:  collation "x" for encoding "UTF8" does not exist', true],
    ['ERROR:  could not access file "$libdir/x": No such file', true],
    ['ERROR:  could not open dictionary file "x"', true],
    ['ERROR:  unrecognized configuration parameter "x"', true],
    ['pg_restore: error: unsupported version (1.16) in file header', true],
    ['server closed the connection unexpectedly', true],
    ['ERROR:  relation "orders" does not exist', false],
  ])('knows what this server just lacks: %s', (message, isLacking) => {
    const server = toTestServer(details);
    expect(server.notComparable.test(message)).toBe(isLacking);
  });

  it.each([
    ['pg_catalog.en_US.utf8', true],
    ['pg_catalog.C.utf8', true],
    ['pg_catalog.fr_FR.utf8', false],
  ])('knows if the full image has the collation %s', (name, isThere) => {
    const server = toTestServer(details);
    const message = `ERROR:  collation "${name}" for encoding "UTF8" does not exist`;
    expect(server.fullImageNeeded.test(message)).toBe(isThere);
  });

  it('has the same encoding and roles', () => {
    const { environment, prepare } = toTestServer({
      version: '17.12',
      encoding: 'LATIN1',
      roles: ['app', 'odd "name"; --'],
      locale,
    });
    expect(environment.POSTGRES_INITDB_ARGS).toContain('--encoding=LATIN1');
    expect(prepare.input).toContain('CREATE ROLE "app" SUPERUSER;');
    expect(prepare.input).toContain(
      'CREATE ROLE "odd ""name""; --" SUPERUSER;',
    );
  });

  it.each([
    [{}, `LC_COLLATE 'en_US.utf8' LC_CTYPE 'en_US.utf8'`],
    [
      { datlocprovider: 'i', daticulocale: 'fr' },
      `LC_COLLATE 'en_US.utf8' LC_CTYPE 'en_US.utf8' LOCALE_PROVIDER icu ICU_LOCALE 'fr'`,
    ],
    [
      { datlocprovider: 'b', datlocale: 'C.UTF-8' },
      `LC_COLLATE 'en_US.utf8' LC_CTYPE 'en_US.utf8' LOCALE_PROVIDER builtin BUILTIN_LOCALE 'C.UTF-8'`,
    ],
  ])('sorts like the real database: %j', (changes, options) => {
    const { prepare } = toTestServer({
      ...details,
      locale: { ...locale, ...changes },
    });
    expect(prepare.input).toContain(`TEMPLATE template0 ${options};`);
  });

  it('has no locale that the images lack for the encoding', () => {
    const { prepare } = toTestServer({ ...details, encoding: 'LATIN1' });
    expect(prepare.input).not.toContain('LC_COLLATE');
  });

  it('may need the full image to sort', () => {
    const { fullImageNeeded } = toTestServer(details);
    const message = 'ERROR:  new row for "t" violates check constraint "c"';
    expect(fullImageNeeded.test(message)).toBe(true);
  });

  describe('restoring a .sql file', () => {
    const end = '--\n-- PostgreSQL database dump complete\n--\n';
    const key = 'a'.repeat(63);
    let folder: string;

    beforeEach(async () => {
      folder = await mkdtemp(join(tmpdir(), 'restore-sql-'));
      const psql = join(folder, 'psql');
      await writeFile(psql, `#!/bin/sh\ncat > "${folder}/input"\n`);
      await chmod(psql, 0o755);
    });

    afterEach(() => rm(folder, { recursive: true }));

    /** With a fake psql, which accepts everything. */
    const restore = (input: string) => {
      const [shell, option, script] = toTestServer(details).restore.sql;
      return spawnSync(
        shell,
        [option, script.replaceAll('/tmp/complete', `${folder}/complete`)],
        { input, env: { PATH: `${folder}:${process.env.PATH}` } },
      );
    };

    it('refuses one that was cut', () => {
      const { status, stderr } = restore('COPY t FROM stdin;\n1\n');
      expect(status).toBe(1);
      expect(stderr.toString()).toContain('its end is missing');
    });

    it('leaves out only what pg_dump adds for newer servers', async () => {
      const kept = `COMMENT ON TABLE t IS 'x\n\\restrict key';\n${end}`;
      const { status } = restore(
        `\\restrict ${key}\nSET idle_in_transaction_session_timeout = 0;\n${kept}\\unrestrict ${key}\n`,
      );
      expect(status).toBe(0);
      await expect(readFile(join(folder, 'input'), 'utf8')).resolves.toBe(kept);
    });
  });
});
