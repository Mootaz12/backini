import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import { Injectable } from '@nestjs/common';
import { type BackupFileFormat, BackupFormat, ERRORS } from '@backini/shared';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import { DatabaseConnectionException } from '@daemon-exceptions/database.exception';
import {
  checkSqlite,
  copySqlite,
  dumpSqlite,
  readSqliteVersion,
  restoreSqlite,
} from '@connections/connectors/sqlite.jobs';
import { runInWorker } from '@connections/connectors/sqlite.worker';
import {
  LOCK_TIMEOUT_MS,
  SQLITE_ERRORS,
  SQLITE_NOT_COMPARABLE,
  SQLITE_TOOL,
  TEMPORARY_FOLDER,
  TEST_LOCK_TIMEOUT_MS,
} from '@connections/constants/sqlite.constants';
import type {
  ConnectionTarget,
  DatabaseConnector,
  ServerVersion,
} from '@connections/types/connection.types';
import type { LocalRestore } from '@connections/types/local-restore.types';

/** A file, read by the SQLite of Node: nothing else is needed. */
@Injectable()
export class SqliteConnector implements DatabaseConnector {
  readonly imageRepository = null;

  readonly isToolInImage = false;

  async test({ databaseName }: ConnectionTarget): Promise<ServerVersion> {
    try {
      const version = await runInWorker(readSqliteVersion, {
        path: databaseName,
        lockTimeoutMs: TEST_LOCK_TIMEOUT_MS,
      });
      return { name: `SQLite ${version}`, major: parseInt(version, 10) };
    } catch (error) {
      const { message } = error as Error;
      const kind = SQLITE_ERRORS.find((known) => known.message.test(message));
      throw new DatabaseConnectionException(
        kind?.error ?? ERRORS.Database.FILE_UNAVAILABLE,
        message,
      );
    }
  }

  prepareTool(): Promise<string> {
    return Promise.resolve(SQLITE_TOOL);
  }

  /** From a copy, so that the file is not locked for long. */
  async *dump(
    { databaseName }: ConnectionTarget,
    format: BackupFileFormat,
    signal: AbortSignal,
  ): AsyncGenerator<Buffer> {
    const folder = await mkdtemp(join(tmpdir(), TEMPORARY_FOLDER));
    const copy = join(folder, 'copy.db');
    const dump = join(folder, 'dump.sql');
    try {
      await runInWorker(
        copySqlite,
        { path: databaseName, copy, lockTimeoutMs: LOCK_TIMEOUT_MS },
        signal,
      );
      if (format === BackupFormat.Compressed) {
        const compressed = createGzip();
        // Its failure also ends what is read below.
        pipeline(createReadStream(copy), compressed, { signal }).catch(
          () => undefined,
        );
        yield* compressed;
      } else {
        await runInWorker(dumpSqlite, { path: copy, dump }, signal);
        yield* createReadStream(dump, { signal });
      }
    } catch (error) {
      throw new BackupFailedException(
        ERRORS.Backup.TOOL_FAILED,
        (error as Error).message,
      );
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }

  describeRestore(): Promise<LocalRestore> {
    return Promise.resolve({
      restore: (format, content, signal) =>
        this.restore(format, content, signal),
      notComparable: SQLITE_NOT_COMPARABLE,
    });
  }

  /** In a throwaway file; gives the version that read it. */
  private async restore(
    format: BackupFileFormat,
    content: Readable,
    signal: AbortSignal,
  ): Promise<string> {
    const folder = await mkdtemp(join(tmpdir(), TEMPORARY_FOLDER));
    const path = join(folder, 'restored.db');
    const dump = join(folder, 'dump.sql');
    try {
      if (format === BackupFormat.Compressed) {
        const file = createWriteStream(path);
        await pipeline(content, createGunzip(), file, { signal });
      } else {
        await pipeline(content, createWriteStream(dump), { signal });
        await runInWorker(restoreSqlite, { path, dump }, signal);
      }
      await runInWorker(checkSqlite, { path }, signal);
      const version = await runInWorker(
        readSqliteVersion,
        { path, lockTimeoutMs: 0 },
        signal,
      );
      return `SQLite ${version}`;
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }
}
