import type { QueryError } from 'mysql2';
import { ERRORS } from '@backini/shared';
import { DatabaseConnectionException } from '@daemon-exceptions/database.exception';
import {
  GRANT,
  LOGIN_ERRORS,
  MAX_PACKET,
  NEEDED_RIGHTS,
  SSL_UNSUPPORTED,
  UNKNOWN_DATABASE,
} from '@connections/constants/mysql.constants';
import type { ConnectionTarget } from '@connections/types/connection.types';

const codeOf = (error: unknown): string => (error as QueryError).code ?? '';

export const isSslUnsupported = (error: unknown): boolean =>
  codeOf(error) === SSL_UNSUPPORTED;

export function toConnectionException(
  error: unknown,
  { host, port, databaseName, username }: ConnectionTarget,
): DatabaseConnectionException {
  const { Database } = ERRORS;
  const code = codeOf(error);
  if (isSslUnsupported(error)) {
    return new DatabaseConnectionException(Database.SSL_UNSUPPORTED, host);
  }
  if (code === UNKNOWN_DATABASE) {
    return new DatabaseConnectionException(
      Database.MISSING_ON_SERVER,
      databaseName,
    );
  }
  if (LOGIN_ERRORS.includes(code)) {
    return new DatabaseConnectionException(Database.LOGIN_REFUSED, username);
  }
  return (error as QueryError).sqlState
    ? new DatabaseConnectionException(
        Database.CONNECTION_REFUSED,
        (error as Error).message,
      )
    : new DatabaseConnectionException(
        Database.SERVER_UNREACHABLE,
        `${host}:${port}`,
      );
}

const quote = (value: string): string =>
  `"${value.replace(/["\\]/g, '\\$&').replaceAll('\n', '\\n').replaceAll('\r', '\\r')}"`;

/** The option file of the client tools. */
export const toOptionFile = (
  { host, port, username, password }: ConnectionTarget,
  settings: string[],
): string =>
  [
    '[client]',
    `host=${quote(host)}`,
    `port=${port}`,
    // Else "localhost" is a socket, which the container has not.
    'protocol=tcp',
    `user=${quote(username)}`,
    `password=${quote(password ?? '')}`,
    'default-character-set=utf8mb4',
    `loose-max-allowed-packet=${MAX_PACKET}`,
    ...settings,
    '',
  ].join('\n');

/** In a grant, `_` and `%` stand for others, unless escaped. */
const isFor = (quoted: string, databaseName: string): boolean => {
  if (quoted === '*') return true;
  const quote = quoted[0];
  const pattern = quoted.slice(1, -1).replaceAll(quote + quote, quote);
  const name = databaseName.toLowerCase();
  // Not a RegExp: the server could send one that never ends.
  let reached = [0];
  for (const token of pattern.toLowerCase().match(/\\[_%]|[^]/g) ?? []) {
    if (token === '%') {
      const [first = name.length + 1] = reached;
      reached = Array.from(
        { length: name.length + 1 - first },
        (_, index) => first + index,
      );
    } else {
      const wanted = token.at(-1);
      reached = reached
        .filter((at) => at < name.length)
        .filter((at) => token === '_' || name[at] === wanted)
        .map((at) => at + 1);
    }
  }
  return reached.includes(name.length);
};

const rightsOf = (grants: string[], databaseName: string): string[] =>
  grants.flatMap((grant) => {
    const { groups } = GRANT.exec(grant) ?? {};
    if (!groups) return [];
    const { database, table } = groups;
    const found = groups.rights.split(', ');
    // Older versions keep all routines in the table mysql.proc.
    const hasRoutines =
      found.includes('SELECT') &&
      isFor(database, 'mysql') &&
      (table !== '*' || database === '*');
    return [
      ...(hasRoutines ? ['EXECUTE'] : []),
      ...(table === '*' && isFor(database, databaseName) ? found : []),
    ];
  });

/** What its tool would leave out without a word. */
export function missingRights(
  grants: string[],
  databaseName: string,
): string[] {
  const isRevoked = (grant: string) => grant.startsWith('REVOKE ');
  const revoked = rightsOf(grants.filter(isRevoked), databaseName);
  const rights = rightsOf(
    grants.filter((grant) => !isRevoked(grant)),
    databaseName,
  );
  if (rights.includes('ALL PRIVILEGES') && !revoked.length) return [];
  return Object.entries(NEEDED_RIGHTS)
    .filter(
      ([name, needed]) =>
        revoked.includes(name) || !rights.some((right) => needed.test(right)),
    )
    .map(([name]) => name);
}
