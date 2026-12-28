import { type BackupFileFormat, BackupFormat } from '@backini/shared';
import {
  DUMP_ARGS,
  MAX_PACKET,
  RESTORED,
} from '@connections/constants/mysql.constants';
import type { MysqlFamily } from '@connections/types/mysql.types';

export const dumpScript = ({ tool, dumpArgs }: MysqlFamily): string =>
  `${tool} --defaults-extra-file="$LOGIN" ${DUMP_ARGS} ${dumpArgs} "$@"`;

/** Elsewhere: AppArmor would limit it like a server of the computer. */
export const startArgs = (server: string, args: string[]): string[] => [
  '-c',
  `cp /usr/sbin/${server} /usr/local/sbin/ &&
exec docker-entrypoint.sh ${server} --basedir=/usr "$@"`,
  'sh',
  ...args,
];

/** By TCP: not before the image has finished its own setup. */
export const isReady = (client: string): string[] => [
  client,
  ...['-h127.0.0.1', '-uroot', '-e', 'SELECT 1'],
];

export const createRestored = (charset: string, collation: string): string =>
  `CREATE DATABASE ${RESTORED} CHARACTER SET ${charset} COLLATE ${collation};`;

/** The client accepts a file that was cut, so its last line is looked for. */
const restore = (client: string, read: string) => [
  'sh',
  '-c',
  `${read} | LC_ALL=C sed -e '/^-- Dump completed/w /tmp/complete' |
  ${client} -uroot --binary-mode --default-character-set=utf8mb4 \\
    --max-allowed-packet=${MAX_PACKET} ${RESTORED} || exit
[ -s /tmp/complete ] || { echo 'The file was cut: its end is missing' >&2; exit 1; }`,
];

export const restoreCommands = (
  client: string,
): Record<BackupFileFormat, string[]> => ({
  [BackupFormat.Sql]: restore(client, 'cat'),
  [BackupFormat.Compressed]: restore(client, 'gunzip'),
});
