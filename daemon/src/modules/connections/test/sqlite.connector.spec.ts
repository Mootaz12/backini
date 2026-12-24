import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { gunzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import {
  type BackupFileFormat,
  BackupFormat,
  DatabaseEngine,
  SslMode,
} from '@backup-manager/shared';
import { SqliteConnector } from '@connections/connectors/sqlite.connector';
import { restoreSqlite } from '@connections/connectors/sqlite.jobs';

const { Sql, Compressed } = BackupFormat;
const VALUES = `(NULL), (1), (-9223372036854775808), (0.1), (2.0), (9e999),
  (-9e999), (1e-300 / 3), (x'00ff'), (x''), (''), ('it''s; "é" 🎉'),
  ('two' || char(13, 10) || 'INSERT INTO lines'), ('a' || char(0) || 'b')`;

const SCHEMA = `
  PRAGMA user_version = 7;
  PRAGMA application_id = 42;
  CREATE TABLE "odd ""name" (id INTEGER PRIMARY KEY AUTOINCREMENT, v,
    "a b" TEXT DEFAULT 'x', twice AS (id * 2) STORED);
  INSERT INTO "odd ""name" (v) VALUES ${VALUES};
  DELETE FROM "odd ""name" WHERE id = 14;
  CREATE TABLE plain (v) -- a comment at the end
  ;
  INSERT INTO plain VALUES ${VALUES};
  DELETE FROM plain WHERE rowid = 2;
  CREATE TABLE pairs (a, b, PRIMARY KEY (a, b)) WITHOUT ROWID;
  INSERT INTO pairs VALUES (1, 'x'), (2, 'y');
  CREATE TABLE log (id);
  CREATE TABLE child (id REFERENCES parent (id));
  INSERT INTO child VALUES (99);
  CREATE TABLE parent (id PRIMARY KEY);
  CREATE VIEW doubled AS SELECT a * 2 AS a FROM pairs;
  CREATE INDEX by_value ON plain (v) WHERE v IS NOT NULL;
  CREATE TRIGGER note AFTER INSERT ON pairs BEGIN
    INSERT INTO log VALUES (new.a);
  END;
  CREATE VIRTUAL TABLE pages USING fts5 (title);
  INSERT INTO pages VALUES ('hello world'), ('other');
  CREATE VIRTUAL TABLE places USING rtree (id, a, b);
  INSERT INTO places VALUES (1, 2, 3);
`;

describe('SqliteConnector', () => {
  const connector = new SqliteConnector();
  const { signal } = new AbortController();
  let folder: string;
  let path: string;

  const targetOf = (databaseName: string) => ({
    engine: DatabaseEngine.Sqlite,
    databaseName,
    host: '',
    port: 0,
    username: '',
    password: null,
    sslMode: SslMode.Disable,
  });

  const create = (sql: string) => {
    const database = new DatabaseSync(path, {
      enableForeignKeyConstraints: false,
    });
    database.exec(sql);
    return database;
  };

  const dump = (format: BackupFileFormat) =>
    buffer(connector.dump(targetOf(path), format, signal));

  const restore = async (format: BackupFileFormat, content: Buffer) =>
    (await connector.describeRestore()).restore(
      format,
      Readable.from([content]),
      signal,
    );

  /** Every object and value. */
  const contentOf = (file: string) => {
    const database = new DatabaseSync(file, { readOnly: true });
    const read = (sql: string) => database.prepare(sql).all();
    const tables = read(
      `SELECT name, wr FROM pragma_table_list WHERE schema = 'main'
      AND type != 'virtual' AND name != 'sqlite_schema' ORDER BY name`,
    );
    const rows = tables.map(({ name, wr }) => {
      const table = `"${String(name).replaceAll('"', '""')}"`;
      const columns = read(`PRAGMA table_xinfo(${table})`).map((column) => {
        const quoted = `"${String(column.name)}"`;
        return `typeof(${quoted}), hex(CAST(${quoted} AS BLOB))`;
      });
      const isTable = !wr && !['doubled'].includes(String(name));
      return [
        name,
        read(
          `SELECT ${isTable ? 'rowid, ' : ''}${columns.join()} FROM ${table}`,
        ),
      ];
    });
    const settings = ['user_version', 'application_id', 'encoding'].map(
      (setting) => read(`PRAGMA ${setting}`),
    );
    const schema = read(
      `SELECT type, name, sql FROM sqlite_schema ORDER BY type, name`,
    );
    database.close();
    return { rows, settings, schema };
  };

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'sqlite-connector-'));
    path = join(folder, 'shop.db');
  });

  afterEach(() => rm(folder, { recursive: true }));

  it('gives the version of SQLite', async () => {
    create('CREATE TABLE a (b)').close();
    await expect(connector.test(targetOf(path))).resolves.toEqual({
      name: expect.stringMatching(/^SQLite 3\.\d+/),
      major: 3,
    });
  });

  it('never creates a missing file', async () => {
    await expect(connector.test(targetOf(path))).rejects.toThrow(
      "The database file can't be read: unable to open database file",
    );
    expect(existsSync(path)).toBe(false);
  });

  it('refuses a file that is not a database', async () => {
    await writeFile(path, 'hello '.repeat(100));
    await expect(connector.test(targetOf(path))).rejects.toThrow(
      'This file is not a SQLite database',
    );
  });

  it.each(['UTF-8', 'UTF-16le'])(
    'makes a .sql that gives the same database, in %s',
    async (encoding) => {
      create(`PRAGMA encoding = '${encoding}'; ${SCHEMA}`).close();
      const content = await dump(Sql);
      const sql = join(folder, 'dump.sql');
      const restored = join(folder, 'restored.db');
      await writeFile(sql, content);
      restoreSqlite({ path: restored, dump: sql });
      const same = contentOf(restored);
      const expected = contentOf(path);
      expect(same.schema).toEqual(expected.schema);
      expect(same.settings).toEqual(expected.settings);
      expect(same.rows).toEqual(expected.rows);
      await expect(restore(Sql, content)).resolves.toMatch(/^SQLite 3/);
    },
  );

  it('makes a .bak that is the compressed file', async () => {
    create(SCHEMA).close();
    const content = await dump(Compressed);
    const restored = join(folder, 'restored.db');
    await writeFile(restored, gunzipSync(content));
    expect(contentOf(restored)).toEqual(contentOf(path));
    await expect(restore(Compressed, content)).resolves.toMatch(/^SQLite 3/);
  });

  it.each([Sql, Compressed] as const)(
    'backs up as %s what is committed while the file is in use',
    async (format) => {
      const database = create(
        `PRAGMA journal_mode = wal; CREATE TABLE a (b);
        INSERT INTO a VALUES ('committed'); BEGIN;
        INSERT INTO a VALUES ('pending')`,
      );
      const content = await dump(format);
      database.close();
      const text = (format === Sql ? content : gunzipSync(content)).toString();
      expect(text).toContain('committed');
      expect(text).not.toContain('pending');
    },
  );

  it('keeps text that is not valid UTF-8 as it is', async () => {
    create(
      `CREATE TABLE a (b); INSERT INTO a VALUES (CAST(x'ff41' AS TEXT))`,
    ).close();
    expect((await dump(Sql)).includes(Buffer.from([39, 255, 65, 39]))).toBe(
      true,
    );
  });

  it('leaves out the counters of dropped tables', async () => {
    create(
      `CREATE TABLE a (id INTEGER PRIMARY KEY AUTOINCREMENT);
      INSERT INTO a VALUES (1); DROP TABLE a; CREATE TABLE b (c)`,
    ).close();
    await expect(restore(Sql, await dump(Sql))).resolves.toMatch(/^SQLite/);
  });

  it('is not misled by what the text of a table says', async () => {
    create(
      `CREATE TABLE a (b DEFAULT 'autoincrement', c DEFAULT 'one
INSERT INTO two');
      INSERT INTO a DEFAULT VALUES`,
    ).close();
    await expect(restore(Sql, await dump(Sql))).resolves.toMatch(/^SQLite/);
  });

  it('backs up an empty database and one with 2000 columns', async () => {
    create('').close();
    await expect(restore(Sql, await dump(Sql))).resolves.toMatch(/^SQLite/);
    const names = Array.from({ length: 2000 }, (_, i) => `c${i}`);
    create(
      `CREATE TABLE wide (${names.join()});
      INSERT INTO wide (c0, c1999) VALUES (1, 2)`,
    ).close();
    await expect(restore(Sql, await dump(Sql))).resolves.toMatch(/^SQLite/);
  });

  it.each([Sql, Compressed] as const)(
    'finds that a %s backup was cut',
    async (format) => {
      create(SCHEMA).close();
      const content = await dump(format);
      await expect(
        restore(format, content.subarray(0, content.length / 2)),
      ).rejects.toThrow();
    },
  );

  it.each([
    ['ENOSPC: no space left on device, write', true],
    ['database or disk is full', true],
    ['no such module: spatial', true],
    ['database disk image is malformed', false],
  ])('blames the backup for "%s": not when %s', async (message, isLacking) => {
    const { notComparable } = await connector.describeRestore();
    expect(notComparable.test(message)).toBe(isLacking);
  });

  it('says why a backup failed', async () => {
    await expect(dump(Compressed)).rejects.toThrow(
      'The backup failed: unable to open database file',
    );
  });

  it('stops when asked, and leaves no copy behind', async () => {
    create(SCHEMA).close();
    const before = await readdir(tmpdir());
    const stop = new AbortController();
    const content = connector.dump(targetOf(path), Sql, stop.signal);
    const first = content.next();
    stop.abort();
    await expect(first).rejects.toThrow();
    const left = (await readdir(tmpdir())).filter(
      (name) =>
        name.startsWith('backup-manager-') &&
        !before.includes(name) &&
        existsSync(join(tmpdir(), name, 'copy.db')),
    );
    expect(left).toEqual([]);
    expect(readFileSync(path).length).toBeGreaterThan(0);
  });
});
