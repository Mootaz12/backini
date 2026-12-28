import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream';
import { createConnection, type RowDataPacket } from 'mysql2/promise';
import {
  type BackupFileFormat,
  BackupFormat,
  DATABASE_ENGINES,
  DATABASE_TIMEOUT_MS,
  DatabaseEngine,
  ERRORS,
  SslMode,
} from '@backini/shared';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import { DatabaseConnectionException } from '@daemon-exceptions/database.exception';
import {
  DETAILS_QUERY,
  DUMP_NOISE,
  GRANTS_QUERY,
  MYSQL_FAMILY,
  NOT_COMPARABLE,
  TEST_ENVIRONMENT,
  TEST_SERVER_ARGS,
} from '@connections/constants/mysql.constants';
import {
  isSslUnsupported,
  missingRights,
  toConnectionException,
  toOptionFile,
} from '@connections/helpers/mysql.helper';
import {
  createRestored,
  dumpScript,
  isReady,
  restoreCommands,
  startArgs,
} from '@connections/helpers/mysql-tools.helper';
import { toImages } from '@connections/helpers/version.helper';
import type { ImageToolsService } from '@connections/services/image-tools.service';
import type {
  ConnectionTarget,
  DatabaseConnector,
  ServerVersion,
} from '@connections/types/connection.types';
import type {
  MysqlDetails,
  MysqlSession,
} from '@connections/types/mysql.types';
import type { TestServer } from '@containers';

/** MySQL and MariaDB: the same protocol, each with its own tools. */
export abstract class MysqlFamilyConnector implements DatabaseConnector {
  readonly isToolInImage = true;

  protected constructor(
    private readonly engine: DatabaseEngine.Mysql | DatabaseEngine.Mariadb,
    private readonly tools: ImageToolsService,
  ) {}

  get imageRepository(): string {
    return this.family.repository;
  }

  async test(target: ConnectionTarget): Promise<ServerVersion> {
    const { version } = (await this.open(target)).details;
    return {
      name: `${DATABASE_ENGINES[this.engine].label} ${version}`,
      major: parseInt(version, 10),
    };
  }

  prepareTool({ name }: ServerVersion): Promise<string> {
    return this.tools.provide(toImages(this.imageRepository, name));
  }

  async *dump(
    target: ConnectionTarget,
    format: BackupFileFormat,
    signal: AbortSignal,
  ): AsyncGenerator<Buffer> {
    const { details, grants, isSsl } = await this.open(target);
    const missing = missingRights(grants, target.databaseName);
    if (missing.length) {
      throw new BackupFailedException(
        ERRORS.Backup.RIGHTS_MISSING,
        missing.join(', '),
      );
    }
    const { withSsl, withoutSsl } = this.family;
    const content = this.tools.run(
      {
        images: toImages(this.imageRepository, details.version),
        login: toOptionFile(target, isSsl ? withSsl : withoutSsl),
        script: dumpScript(this.family),
        args: ['--', target.databaseName],
        noise: DUMP_NOISE,
      },
      signal,
    );
    if (format === BackupFormat.Sql) {
      yield* content;
      return;
    }
    // Its failure also ends what is read here.
    const compressed = createGzip();
    pipeline(content, compressed, () => undefined);
    yield* compressed;
  }

  async describeRestore(target: ConnectionTarget): Promise<TestServer> {
    const { details } = await this.open(target);
    const { client, server } = this.family;
    const images = toImages(this.imageRepository, details.version);
    return {
      images,
      fullImages: images,
      fullImageNeeded: /(?!)/,
      environment: TEST_ENVIRONMENT,
      user: 'mysql',
      entrypoint: 'sh',
      args: startArgs(server, [
        ...TEST_SERVER_ARGS,
        `--lower-case-table-names=${details.lowerCaseNames}`,
      ]),
      isReady: isReady(client),
      prepare: {
        command: [client, '-uroot'],
        input: createRestored(details.charset, details.collation),
      },
      restore: restoreCommands(client),
      notComparable: NOT_COMPARABLE,
    };
  }

  private get family() {
    return MYSQL_FAMILY[this.engine];
  }

  /** Throws DatabaseConnectionException. */
  private async open(target: ConnectionTarget): Promise<MysqlSession> {
    const isSsl = target.sslMode !== SslMode.Disable;
    try {
      const session = await this.connect(target, isSsl);
      this.checkEngine(session.details.version);
      return session;
    } catch (error) {
      if (error instanceof DatabaseConnectionException) throw error;
      if (target.sslMode === SslMode.Prefer && isSslUnsupported(error)) {
        return this.open({ ...target, sslMode: SslMode.Disable });
      }
      throw toConnectionException(error, target);
    }
  }

  private async connect(
    { host, port, username, password, databaseName }: ConnectionTarget,
    isSsl: boolean,
  ): Promise<MysqlSession> {
    const connection = await createConnection({
      host,
      port,
      user: username,
      password: password ?? '',
      database: databaseName,
      // Encrypted, certificate not verified: like PostgreSQL's "require".
      ssl: isSsl ? { rejectUnauthorized: false } : undefined,
      connectTimeout: DATABASE_TIMEOUT_MS,
    });
    // Unhandled, a dropped connection would stop the daemon.
    connection.on('error', () => undefined);
    try {
      const [rows] = await connection.query<(MysqlDetails & RowDataPacket)[]>({
        sql: DETAILS_QUERY,
        timeout: DATABASE_TIMEOUT_MS,
      });
      const [grants] = await connection.query<RowDataPacket[]>({
        sql: GRANTS_QUERY,
        timeout: DATABASE_TIMEOUT_MS,
      });
      return {
        details: rows[0],
        grants: grants.map((grant) => String(Object.values(grant)[0])),
        isSsl,
      };
    } finally {
      connection.destroy();
    }
  }

  /** The tools of one can't back up the other. */
  private checkEngine(version: string): void {
    const engine = /mariadb/i.test(version)
      ? DatabaseEngine.Mariadb
      : DatabaseEngine.Mysql;
    if (engine === this.engine) return;
    throw new DatabaseConnectionException(
      ERRORS.Database.WRONG_ENGINE,
      DATABASE_ENGINES[engine].label,
    );
  }
}
