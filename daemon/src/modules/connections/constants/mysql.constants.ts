import { DatabaseEngine } from '@backini/shared';
import type { MysqlFamily } from '@connections/types/mysql.types';

export const DETAILS_QUERY = `SELECT VERSION() AS version,
  @@lower_case_table_names AS lowerCaseNames,
  default_character_set_name AS charset, default_collation_name AS collation
  FROM information_schema.schemata WHERE schema_name = DATABASE()`;

export const GRANTS_QUERY = 'SHOW GRANTS';

/** Rights, and the database or table they are for. */
export const GRANT =
  /^(?:GRANT|REVOKE) (?<rights>.+?) ON (?<database>\*|`(?:[^`]|``)+`|"(?:[^"]|"")+")\.(?<table>\*|[`"]proc[`"]) (?:TO|FROM) /;

/** One of each is needed: else its tool leaves things out, unsaid. */
export const NEEDED_RIGHTS = {
  TRIGGER: /^TRIGGER$/,
  EXECUTE:
    /^(EXECUTE|(CREATE|ALTER) ROUTINE|SHOW_ROUTINE|SHOW CREATE ROUTINE)$/,
};

export const SSL_UNSUPPORTED = 'HANDSHAKE_NO_SSL_SUPPORT';

export const UNKNOWN_DATABASE = 'ER_BAD_DB_ERROR';

export const LOGIN_ERRORS = [
  'ER_ACCESS_DENIED_ERROR',
  'ER_DBACCESS_DENIED_ERROR',
  'ER_ACCESS_DENIED_NO_PASSWORD_ERROR',
];

/** One moment of the database, with all that is in it. */
export const DUMP_ARGS = [
  '--single-transaction',
  '--routines',
  '--events',
  '--triggers',
  '--hex-blob',
  '--no-tablespaces',
].join(' ');

/** What differs between the two. */
export const MYSQL_FAMILY: Record<
  DatabaseEngine.Mysql | DatabaseEngine.Mariadb,
  MysqlFamily
> = {
  [DatabaseEngine.Mysql]: {
    repository: 'mysql',
    server: 'mysqld',
    tool: 'mysqldump',
    dumpArgs: '--set-gtid-purged=OFF --loose-column-statistics=0',
    client: 'mysql',
    withSsl: ['ssl-mode=REQUIRED'],
    // A server then hides the password with its own key.
    withoutSsl: ['ssl-mode=DISABLED', 'loose-get-server-public-key'],
  },
  [DatabaseEngine.Mariadb]: {
    repository: 'mariadb',
    server: 'mariadbd',
    tool: 'mariadb-dump',
    dumpArgs: '',
    client: 'mariadb',
    withSsl: ['ssl', 'skip-ssl-verify-server-cert'],
    withoutSsl: ['skip-ssl'],
  },
};

export const DUMP_NOISE =
  /^(mysqldump|mariadb-dump): (Error: )?|^WARNING: .*\n/gm;

/** The largest value a server can send. */
export const MAX_PACKET = '1G';

export const RESTORED = 'restored';

/** It is thrown away: no need to protect it from a power cut. */
export const TEST_SERVER_ARGS = [
  '--skip-log-bin',
  '--innodb-flush-log-at-trx-commit=0',
  '--innodb-doublewrite=0',
  '--event-scheduler=OFF',
  `--max-allowed-packet=${MAX_PACKET}`,
];

/** Nobody can reach it: it has no network. */
export const TEST_ENVIRONMENT = {
  MYSQL_ALLOW_EMPTY_PASSWORD: 'yes',
  MARIADB_ALLOW_EMPTY_ROOT_PASSWORD: 'yes',
};

/** What the real server has, or how the test server ended. */
export const NOT_COMPARABLE = new RegExp(
  [
    'Unknown storage engine',
    'Plugin .+ is not loaded',
    'Unknown collation',
    'Unknown character set',
    'Can.t (open shared library|initialize function)',
    'keyring',
    'Lost connection to',
    'server has gone away',
    'Can.t connect to',
    'No space left on device',
    'is full',
    'Out of memory',
  ].join('|'),
  'i',
);
