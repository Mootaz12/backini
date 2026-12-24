import { type BackupFileFormat, BackupFormat } from '@backup-manager/shared';

export const TEST_IMAGE_REPOSITORY = 'postgres';

/** What the backup expects of the server; anyone can read it. */
export const SERVER_DETAILS_QUERY = `SELECT
  current_setting('server_version') AS version,
  current_setting('server_encoding') AS encoding,
  ARRAY(SELECT rolname::text FROM pg_roles
    WHERE rolname !~ '^pg_' AND rolname <> 'postgres') AS roles,
  -- As JSON: its columns differ between versions.
  (SELECT row_to_json(d) FROM pg_database d
    WHERE datname = current_database()) AS locale`;

const RESTORED = 'restored';

/** Role names are sent in it, whatever the server's encoding. */
export const SET_ENCODING = `SET client_encoding = 'UTF8';`;

export const CREATE_RESTORED = `CREATE DATABASE ${RESTORED} TEMPLATE template0`;

/** Those that every image has, for every encoding. */
export const PLAIN_LOCALES = ['C', 'POSIX'];

export const LOCALE_PROVIDERS: Record<
  string,
  { name: string; option: string } | undefined
> = {
  i: { name: 'icu', option: 'ICU_LOCALE' },
  b: { name: 'builtin', option: 'BUILTIN_LOCALE' },
};

const LOGIN = ['-U', 'postgres'];

/** It is thrown away: no need to protect it from a power cut. */
export const TEST_SERVER_ARGS = [
  'fsync=off',
  'synchronous_commit=off',
  'full_page_writes=off',
].flatMap((setting) => ['-c', setting]);

/** By TCP: not before the image has finished its own setup. */
export const IS_READY = ['pg_isready', '-h', '127.0.0.1', ...LOGIN];

export const PREPARE = ['psql', '-qX', '-v', 'ON_ERROR_STOP=1', ...LOGIN];

/** Newer than the server: only pg_dump writes them. */
const TOO_NEW = [
  '/^\\\\(un)?restrict [A-Za-z0-9]{20,}$/d',
  '/^SET idle_in_transaction_session_timeout = 0;$/d',
];

/** psql accepts a file that was cut, so its last line is looked for. */
const RESTORE_SQL = `LC_ALL=C sed -E ${TOO_NEW.map((line) => `-e '${line}'`).join(' ')} \\
    -e '/^-- PostgreSQL database dump complete$/w /tmp/complete' |
  psql -qX -o /dev/null -v ON_ERROR_STOP=1 -U postgres -d ${RESTORED} || exit
[ -s /tmp/complete ] || { echo 'The file was cut: its end is missing' >&2; exit 1; }`;

export const RESTORE_COMMANDS: Record<BackupFileFormat, string[]> = {
  [BackupFormat.Sql]: ['sh', '-c', RESTORE_SQL],
  [BackupFormat.Compressed]: [
    'pg_restore',
    '--exit-on-error',
    ...LOGIN,
    '-d',
    RESTORED,
  ],
};

/** What sorts or reads letters as only the full image does. */
export const FULL_IMAGE_NEEDED = new RegExp(
  [
    String.raw`collation "[^"]*\b(en_US|C\.utf-?8)[^"]*" for encoding`,
    'violates (check|partition) constraint',
    'no partition of relation',
    'empty range bound',
    'would overlap partition',
    'range lower bound must be',
  ].join('|'),
  'i',
);

/** What the real server has, or how the test server ended. */
export const NOT_COMPARABLE = new RegExp(
  [
    'extension "[^"]+" is not available',
    'could not open extension control file',
    'could not access file "',
    'could not open (dictionary|affix|stop-word|thesaurus|synonym) file',
    'collation "[^"]+" for encoding',
    'could not create locale',
    // The backup was made by a newer pg_dump.
    'unrecognized configuration parameter',
    'unsupported version .+ in file header',
    'invalid input syntax for type money',
    'tablespace "[^"]+" does not exist',
    'server closed the connection',
    'terminating connection',
    'the database system is',
    'No space left on device',
    'out of memory',
  ].join('|'),
  'i',
);
