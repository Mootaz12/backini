import type {
  SqliteColumn,
  SqliteCopy,
  SqliteDump,
  SqliteFile,
  SqliteObject,
  SqliteTable,
} from '@connections/types/sqlite.types';

// Sent to a worker as text: each uses only what it defines itself.

/** Gives the version of SQLite; throws when it can't read the file. */
export function readSqliteVersion({ path, lockTimeoutMs }: SqliteFile): string {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const database = new DatabaseSync(path, {
    readOnly: true,
    timeout: lockTimeoutMs,
  });
  try {
    database.prepare('SELECT count(*) FROM sqlite_schema').get();
    const row = database.prepare('SELECT sqlite_version() AS version').get();
    return String(row?.version);
  } finally {
    database.close();
  }
}

/** The file as it is at one moment, even while it is written to. */
export async function copySqlite({
  path,
  copy,
  lockTimeoutMs,
}: SqliteCopy): Promise<void> {
  const { DatabaseSync, backup } = process.getBuiltinModule('node:sqlite');
  const database = new DatabaseSync(path, {
    readOnly: true,
    timeout: lockTimeoutMs,
  });
  try {
    // Without a lock first, it would wait for ever for a locked file.
    database.exec('BEGIN');
    database.prepare('SELECT count(*) FROM sqlite_schema').get();
    // All pages at once.
    await backup(database, copy, { rate: 2 ** 31 - 1 });
  } finally {
    database.close();
  }
}

/** Writes the SQL that creates the database again. */
export function dumpSqlite({ path, dump }: SqliteDump): void {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const fs = process.getBuiltinModule('node:fs');
  const database = new DatabaseSync(path, { readOnly: true });
  const file = fs.openSync(dump, 'w', 0o600);
  let waiting: Uint8Array[] = [];
  let size = 0;

  const flush = () => {
    const content = Buffer.concat(waiting);
    for (let start = 0; start < content.length;) {
      start += fs.writeSync(file, content, start);
    }
    waiting = [];
    size = 0;
  };
  const write = (line: string | Uint8Array) => {
    const bytes = typeof line === 'string' ? Buffer.from(line) : line;
    waiting.push(bytes, Buffer.from('\n'));
    size += bytes.length + 1;
    if (size > 1024 * 1024) flush();
  };
  const read = <T>(sql: string, ...values: string[]) =>
    database.prepare(sql).all(...values) as T[];
  const setting = (name: string) =>
    Object.values(read<object>(`PRAGMA ${name}`)[0])[0] as string | number;
  const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;
  // A comment at its end would hide the semicolon.
  const end = (sql: string) => (sql.includes('--') ? `${sql}\n;` : `${sql};`);

  const encoding = String(setting('encoding'));
  const isUtf8 = encoding === 'UTF-8';

  /** SQL that gives a value as SQL, always on one line. */
  const literal = (column: string) =>
    `CASE WHEN typeof(${column}) = 'text' AND (instr(${column}, char(10)) OR
      instr(${column}, char(13)) OR instr(${column}, char(0)))
    THEN 'CAST(X''' || hex(CAST(${column} AS BLOB)) || ''' AS TEXT)'
    ELSE quote(${column}) END`;
  /** In halves: SQLite limits how deep an expression goes. */
  const join = (values: string[]): string => {
    if (values.length === 1) return values[0];
    const half = values.length >> 1;
    return `(${join(values.slice(0, half))}) || ',' || (${join(values.slice(half))})`;
  };

  const writeRows = ({ name, wr }: SqliteTable) => {
    const all = read<SqliteColumn>(
      'SELECT name, type, pk, hidden FROM pragma_table_xinfo(?)',
      name,
    );
    const columns = all.filter(({ hidden }) => !hidden);
    const keys = all.filter(({ pk }) => pk);
    const isRowidNamed =
      keys.length === 1 && keys[0].type.toUpperCase() === 'INTEGER';
    // Full-text indexes refer to it.
    const hasOwnRowid =
      !wr &&
      !isRowidNamed &&
      !all.some((column) => column.name.toLowerCase() === 'rowid');
    const names = [
      ...(hasOwnRowid ? ['rowid'] : []),
      ...columns.map((column) => quote(column.name)),
    ];
    const start = `INSERT INTO ${quote(name)}(${names.join(',')}) VALUES(`;
    const row = `'${start.replaceAll("'", "''")}' || ${join(names.map(literal))} || ');'`;
    // As bytes: text that is not valid UTF-8 stays as it is.
    const sql = `SELECT ${isUtf8 ? `CAST(${row} AS BLOB)` : row} AS line FROM ${quote(name)}`;
    for (const { line } of database.prepare(sql).iterate()) {
      write(line as string | Uint8Array);
    }
  };

  try {
    const tables = read<SqliteTable & { type: string }>(
      `SELECT name, type, wr FROM pragma_table_list WHERE schema = 'main'`,
    );
    const shadows = tables.filter(({ type }) => type === 'shadow');
    const created = read<SqliteObject>(
      `SELECT name, sql FROM sqlite_schema
      WHERE type = 'table' AND name NOT LIKE 'sqlite~_%' ESCAPE '~'
      ORDER BY rowid`,
    );
    const isVirtual = ({ sql }: SqliteObject) =>
      /^\s*create\s+virtual\s/i.test(sql);
    const isShadow = ({ name }: SqliteObject) =>
      shadows.some((shadow) => shadow.name === name);

    write('-- SQLite database dump');
    write('PRAGMA foreign_keys=OFF;');
    if (!isUtf8) write(`PRAGMA encoding='${encoding}';`);
    if (setting('auto_vacuum')) {
      write(`PRAGMA auto_vacuum=${setting('auto_vacuum')};`);
    }
    write('BEGIN TRANSACTION;');
    write(`PRAGMA application_id=${setting('application_id')};`);
    write(`PRAGMA user_version=${setting('user_version')};`);

    for (const table of created) {
      if (isVirtual(table) || isShadow(table)) continue;
      write(end(table.sql));
      const { wr = 0 } = tables.find(({ name }) => name === table.name) ?? {};
      writeRows({ name: table.name, wr });
    }
    // They create their shadow tables, which hold their data.
    for (const { sql } of created.filter(isVirtual)) write(end(sql));
    for (const shadow of shadows) {
      write(`DELETE FROM ${quote(shadow.name)};`);
      writeRows(shadow);
    }
    const [counters] = read(
      `SELECT 1 FROM sqlite_schema WHERE name = 'sqlite_sequence'`,
    );
    // It outlives the tables that need it, but empty.
    if (counters && read('SELECT 1 FROM sqlite_sequence LIMIT 1').length) {
      write('DELETE FROM sqlite_sequence;');
      writeRows({ name: 'sqlite_sequence', wr: 0 });
    }
    write('-- Views, triggers and indexes');
    const others = read<SqliteObject>(
      `SELECT name, sql FROM sqlite_schema
      WHERE type IN ('view', 'trigger', 'index') AND sql IS NOT NULL
      ORDER BY type DESC, rowid`,
    );
    for (const { sql } of others) write(end(sql));
    write('COMMIT;');
    flush();
  } finally {
    fs.closeSync(file);
    database.close();
  }
}

/** Creates a database from what `dumpSqlite` wrote. */
export function restoreSqlite({ path, dump }: SqliteDump): void {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const fs = process.getBuiltinModule('node:fs');
  // As the sqlite3 command opens it.
  const database = new DatabaseSync(path, {
    defensive: false,
    enableForeignKeyConstraints: false,
    enableDoubleQuotedStringLiterals: true,
  });
  const file = fs.openSync(dump, 'r');
  const decoder = new TextDecoder();
  const bytes = Buffer.alloc(1024 * 1024);
  let statements: string[] = [];
  let hasRows = true;
  let text = '';

  const run = () => {
    if (statements.length) database.exec(statements.join('\n'));
    statements = [];
  };
  const add = (line: string) => {
    // A row at a time: a string can't hold a big file.
    const isNext = !statements.length || statements.at(-1)?.endsWith(';');
    if (hasRows && isNext && line.startsWith('INSERT INTO ')) run();
    if (line === '-- Views, triggers and indexes') {
      run();
      hasRows = false;
    }
    statements.push(line);
  };
  try {
    for (;;) {
      const count = fs.readSync(file, bytes);
      text += decoder.decode(bytes.subarray(0, count), { stream: count > 0 });
      const lines = text.split('\n');
      text = lines.pop() ?? '';
      lines.forEach(add);
      if (!count) break;
    }
    add(text);
    run();
    if (hasRows || database.isTransaction) {
      throw new Error('The file was cut: its end is missing');
    }
  } finally {
    fs.closeSync(file);
    database.close();
  }
}

/** Throws what is wrong in the file. */
export function checkSqlite({ path }: Pick<SqliteFile, 'path'>): void {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const database = new DatabaseSync(path, { readOnly: true });
  try {
    const rows = database.prepare('PRAGMA integrity_check(5)').all();
    const problems = rows.map((row) => String(Object.values(row)[0]));
    if (problems[0] !== 'ok') throw new Error(problems.join('\n'));
  } finally {
    database.close();
  }
}
