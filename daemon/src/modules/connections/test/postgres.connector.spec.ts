import { once } from 'node:events';
import { buffer } from 'node:stream/consumers';
import { createServer, type AddressInfo, type Server } from 'node:net';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { DatabaseError } from 'pg';
import {
  type BackupFileFormat,
  BackupFormat,
  DatabaseEngine,
  ERRORS,
  SslMode,
} from '@backup-manager/shared';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import type { PostgresToolsService } from '@connections/services/postgres-tools.service';
import type {
  ConnectionTarget,
  ServerVersion,
} from '@connections/types/connection.types';

const { TEST_POSTGRES_URL } = process.env;
const { Database } = ERRORS;

/** Authentication requests of the PostgreSQL protocol. */
const CLEARTEXT_PASSWORD = 3;
const GSS = 7;

const SSL_REQUEST_CODE = 80877103;

const message = (type: string, body: Buffer): Buffer => {
  const header = Buffer.alloc(5);
  header.write(type);
  header.writeInt32BE(body.length + 4, 1);
  return Buffer.concat([header, body]);
};

const authentication = (request: number): Buffer => {
  const body = Buffer.alloc(4);
  body.writeInt32BE(request);
  return message('R', body);
};

/** The one installed here. */
const tools = {
  provide: () => Promise.resolve({ major: 17, path: 'pg_dump' }),
} as unknown as PostgresToolsService;

const WRONG_PASSWORD = message(
  'E',
  Buffer.from('SFATAL\0C28P01\0Mrefused\0\0'),
);

describe('PostgresConnector, on a fake server', () => {
  const connector = new PostgresConnector(tools);
  let server: Server;
  let passwords: string[];

  /** Without SSL; asks every login for `request`. */
  const listen = async (request: number): Promise<ConnectionTarget> => {
    passwords = [];
    server = createServer((socket) => {
      socket.on('data', (data: Buffer) => {
        if (data[0] === 'p'.charCodeAt(0)) {
          passwords.push(data.subarray(5, -1).toString());
          socket.end(WRONG_PASSWORD);
        } else if (
          data.length === 8 &&
          data.readInt32BE(4) === SSL_REQUEST_CODE
        ) {
          socket.write('N');
        } else if (data[0] === 0) {
          socket.write(authentication(request));
        }
      });
    }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
      engine: DatabaseEngine.Postgres,
      host: '127.0.0.1',
      port: (server.address() as AddressInfo).port,
      databaseName: 'shop',
      username: 'postgres',
      password: null,
      sslMode: SslMode.Disable,
    };
  };

  afterEach(() => {
    jest.restoreAllMocks();
    server?.close();
  });

  it.each([SslMode.Disable, SslMode.Prefer])(
    'survives a login reply pg cannot read, with SSL mode %s',
    async (sslMode) => {
      const target = await listen(GSS);
      await expect(
        connector.test({ ...target, sslMode }),
      ).rejects.toMatchObject({ code: Database.SERVER_UNREACHABLE.code });
    },
  );

  it('never sends the password of its own environment', async () => {
    const { PGPASSWORD } = process.env;
    process.env.PGPASSWORD = 'of-the-shell';
    try {
      const target = await listen(CLEARTEXT_PASSWORD);
      await expect(connector.test(target)).rejects.toMatchObject({
        code: Database.LOGIN_REFUSED.code,
      });
      expect(passwords).toEqual(['']);
    } finally {
      if (PGPASSWORD === undefined) delete process.env.PGPASSWORD;
      else process.env.PGPASSWORD = PGPASSWORD;
    }
  });
});

/** The server refuses a login, which a fake one can only do over TLS. */
describe('PostgresConnector, with SSL mode prefer', () => {
  const connector = new PostgresConnector(tools);
  const target: ConnectionTarget = {
    engine: DatabaseEngine.Postgres,
    host: 'localhost',
    port: 5432,
    databaseName: 'shop',
    username: 'postgres',
    password: 'secret',
    sslMode: SslMode.Prefer,
  };
  const refusal = (code: string) =>
    Object.assign(new DatabaseError(code, 0, 'error'), { code });
  const connect = () =>
    jest.spyOn(
      connector as unknown as {
        connect: (to: ConnectionTarget, ssl: boolean) => Promise<ServerVersion>;
      },
      'connect',
    );

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retries without SSL when the SSL login is refused', async () => {
    const spy = connect()
      .mockRejectedValueOnce(refusal('28000'))
      .mockResolvedValueOnce({ name: 'PostgreSQL 17.2', major: 17 });
    await expect(connector.test(target)).resolves.toEqual({
      name: 'PostgreSQL 17.2',
      major: 17,
    });
    expect(spy.mock.calls.map(([, ssl]) => ssl)).toEqual([true, false]);
  });

  it("answers the retry's error", async () => {
    connect()
      .mockRejectedValueOnce(refusal('28000'))
      .mockRejectedValueOnce(refusal('3D000'));
    await expect(connector.test(target)).rejects.toMatchObject({
      code: Database.MISSING_ON_SERVER.code,
    });
  });

  it.each([
    ['a wrong password', SslMode.Prefer, '28P01'],
    ['required SSL', SslMode.Require, '28000'],
  ])('does not retry for %s', async (_case, sslMode, code) => {
    const spy = connect().mockRejectedValue(refusal(code));
    await expect(connector.test({ ...target, sslMode })).rejects.toMatchObject({
      code: Database.LOGIN_REFUSED.code,
    });
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

/** Needs a real server, without SSL: see the README. */
const describeWithServer = TEST_POSTGRES_URL ? describe : describe.skip;

describeWithServer('PostgresConnector, on a real server', () => {
  const url = new URL(TEST_POSTGRES_URL ?? 'postgres://unused');
  const connector = new PostgresConnector(tools);
  const target: ConnectionTarget = {
    engine: DatabaseEngine.Postgres,
    host: url.hostname,
    port: Number(url.port),
    databaseName: url.pathname.slice(1),
    username: url.username,
    password: url.password,
    sslMode: SslMode.Disable,
  };
  const test = (change: Partial<ConnectionTarget> = {}) =>
    connector.test({ ...target, ...change });

  it.each<[BackupFileFormat, string]>([
    [BackupFormat.Sql, 'PostgreSQL database dump complete'],
    [BackupFormat.Compressed, 'PGDMP'],
  ])('dumps the database as %s', async (format, content) => {
    const dump = await buffer(
      connector.dump(target, format, new AbortController().signal),
    );
    expect(dump.toString('latin1')).toContain(content);
  });

  it('says why the dump fails', async () => {
    const dump = connector.dump(
      { ...target, password: 'wrong' },
      BackupFormat.Sql,
      new AbortController().signal,
    );
    await expect(buffer(dump)).rejects.toMatchObject({
      code: Database.LOGIN_REFUSED.code,
    });
  });

  it.each([SslMode.Disable, SslMode.Prefer])(
    'logs in with SSL mode %s',
    async (sslMode) => {
      await expect(test({ sslMode })).resolves.toEqual({
        name: expect.stringMatching(/^PostgreSQL \d+\.\d+/),
        major: expect.any(Number),
      });
    },
  );

  it.each([
    [
      'a missing database',
      { databaseName: 'nope' },
      Database.MISSING_ON_SERVER,
    ],
    ['a wrong password', { password: 'wrong' }, Database.LOGIN_REFUSED],
    ['no password', { password: null }, Database.LOGIN_REFUSED],
    ['an unknown user', { username: 'nobody' }, Database.LOGIN_REFUSED],
    ['a closed port', { port: 1 }, Database.SERVER_UNREACHABLE],
    ['an unknown host', { host: 'db.invalid' }, Database.SERVER_UNREACHABLE],
    ['required SSL', { sslMode: SslMode.Require }, Database.SSL_UNSUPPORTED],
  ])('refuses %s', async (_case, change, { code }) => {
    await expect(test(change)).rejects.toMatchObject({ code });
  });
});
