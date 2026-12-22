import { describe, expect, it } from '@jest/globals';
import { DatabaseEngine, ERRORS, SslMode } from '@backup-manager/shared';
import { PostgresConnector } from '@connections/connectors/postgres.connector';
import type { ConnectionTarget } from '@connections/types/connection.types';

const { TEST_POSTGRES_URL } = process.env;
const { Database } = ERRORS;

/** Needs a real server, without SSL: see the README. */
const describeWithServer = TEST_POSTGRES_URL ? describe : describe.skip;

describeWithServer('PostgresConnector, on a real server', () => {
  const url = new URL(TEST_POSTGRES_URL ?? 'postgres://unused');
  const connector = new PostgresConnector();
  const test = (change: Partial<ConnectionTarget> = {}) =>
    connector.test({
      engine: DatabaseEngine.Postgres,
      host: url.hostname,
      port: Number(url.port),
      databaseName: url.pathname.slice(1),
      username: url.username,
      password: url.password,
      sslMode: SslMode.Disable,
      ...change,
    });

  it.each([SslMode.Disable, SslMode.Prefer])(
    'logs in with SSL mode %s',
    async (sslMode) => {
      await expect(test({ sslMode })).resolves.toMatch(/^PostgreSQL \d+\.\d+/);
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
