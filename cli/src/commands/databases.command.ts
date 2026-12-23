import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { Argument, Command, InvalidArgumentError, Option } from 'commander';
import {
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  DatabaseEngine,
  HEALTH_CHECKS_KEPT_DAYS,
  HealthCheckStatus,
  SslMode,
} from '@backup-manager/shared';
import {
  DatabaseResponseSchema,
  type HealthChecksQuery,
} from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import {
  printConnectionTest,
  printDatabases,
  printHealth,
  printHealthChecks,
} from '../helpers/print.helper';
import { readPassword } from '../helpers/password.helper';

dayjs.extend(customParseFormat);

const DATE_INPUT_FORMATS = [
  DATE_FORMAT,
  `${DATE_FORMAT} HH:mm`,
  `${DATE_FORMAT}THH:mm`,
  DATE_TIME_FORMAT,
];

/** Parses a date in local time. */
function toDate(value: string): dayjs.Dayjs {
  const date = dayjs(value, DATE_INPUT_FORMATS, true);
  if (!date.isValid()) {
    throw new InvalidArgumentError('Use a date like "2026-12-22 14:30".');
  }
  return date;
}

const toRangeStart = (value: string): string => toDate(value).toISOString();

/** The whole day or minute is included, as precise as it was typed. */
function toRangeEnd(value: string): string {
  const date = toDate(value);
  if (value.length === DATE_FORMAT.length)
    return date.endOf('day').toISOString();
  const hasSeconds = value.length === DATE_TIME_FORMAT.length;
  return date.endOf(hasSeconds ? 'second' : 'minute').toISOString();
}

function toId(value: string): string {
  const id = DatabaseResponseSchema.shape.id.safeParse(value);
  if (!id.success) {
    throw new InvalidArgumentError('Use an id as "db list" shows it.');
  }
  return id.data.toLowerCase();
}

interface DatabaseOptions {
  name?: string;
  engine?: DatabaseEngine;
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  sslMode?: SslMode;
  password?: boolean;
  clearPassword?: boolean;
}

type RequiredConnection = Required<
  Pick<DatabaseOptions, 'host' | 'database' | 'user'>
>;
type RequiredOptions = RequiredConnection & { name: string };

const hasConnection = <T extends DatabaseOptions>(
  options: T,
): options is T & RequiredConnection =>
  Boolean(options.host && options.database && options.user);

const toConnection = <T extends DatabaseOptions>(options: T) => ({
  engine: options.engine,
  host: options.host as T['host'],
  port: options.port,
  databaseName: options.database as T['database'],
  username: options.user as T['user'],
  sslMode: options.sslMode,
});

const engineOption = () =>
  new Option('--engine <engine>', 'database engine').choices(
    Object.values(DatabaseEngine),
  );

const sslModeOption = () =>
  new Option('--ssl-mode <mode>', 'SSL mode').choices(Object.values(SslMode));

const idArgument = (name: '<id>' | '[id]') =>
  new Argument(name).argParser(toId);

export function databasesCommand(daemon: DaemonClient): Command {
  const databases = new Command('databases')
    .alias('db')
    .description('Manage the registered databases');

  databases
    .command('list')
    .description('List the databases, newest first')
    .action(async () => printDatabases(await daemon.listDatabases()));

  databases
    .command('get')
    .addArgument(idArgument('<id>'))
    .description('Show a database')
    .action(async (id: string) =>
      printDatabases([await daemon.getDatabase(id)]),
    );

  databases
    .command('test')
    .addArgument(idArgument('[id]'))
    .description('Test a saved database, or a connection before adding it')
    .option('--host <host>', 'server host')
    .option('--port <port>', 'port', Number)
    .option('--database <database>', 'database to connect to')
    .option('--user <user>', 'user to connect as')
    .option('--password', 'ask for the password, or read it from stdin')
    .addOption(engineOption())
    .addOption(sslModeOption())
    .action(
      async (
        id: string | undefined,
        options: DatabaseOptions,
        command: Command,
      ) => {
        if (!id && !hasConnection(options)) {
          command.error(
            'error: give the id of a database, or --host, --database and --user',
          );
        }
        const password = options.password ? await readPassword() : undefined;
        if (id) {
          printConnectionTest(
            await daemon.testSavedConnection(id, {
              ...toConnection(options),
              password,
            }),
          );
        } else if (hasConnection(options)) {
          printConnectionTest(
            await daemon.testConnection({ ...toConnection(options), password }),
          );
        }
      },
    );

  databases
    .command('health')
    .addArgument(idArgument('[id]'))
    .description(
      `Show if each database is up, or the health checks of one, newest first (kept ${HEALTH_CHECKS_KEPT_DAYS} days)`,
    )
    .option('--from <date>', 'with an id: from this local date', toRangeStart)
    .option(
      '--to <date>',
      'with an id: up to this local date, included',
      toRangeEnd,
    )
    .addOption(
      new Option('--status <status>', 'with an id: only these checks').choices(
        Object.values(HealthCheckStatus),
      ),
    )
    .option('--page <page>', 'with an id: page to show', Number)
    .action(
      async (
        id: string | undefined,
        query: HealthChecksQuery,
        command: Command,
      ) => {
        if (id) {
          const checks = await daemon.listHealthChecks(id, query);
          return printHealthChecks(checks, query.page);
        }
        if (Object.keys(query).length) {
          command.error(
            'error: --from, --to, --status and --page need the id of a database',
          );
        }
        const [registered, checks] = await Promise.all([
          daemon.listDatabases(),
          daemon.listLatestHealthChecks(),
        ]);
        printHealth(registered, checks);
      },
    );

  databases
    .command('add')
    .description('Register a database, once the daemon can log in to it')
    .requiredOption('--name <name>', 'unique name')
    .requiredOption('--host <host>', 'server host')
    .option('--port <port>', "port (default: the engine's usual one)", Number)
    .requiredOption('--database <database>', 'database to back up')
    .requiredOption('--user <user>', 'user to connect as')
    .option('--password', 'ask for the password, or read it from stdin')
    .addOption(engineOption())
    .addOption(sslModeOption())
    .action(async (options: DatabaseOptions & RequiredOptions) => {
      const created = await daemon.createDatabase({
        ...toConnection(options),
        name: options.name,
        password: options.password ? await readPassword() : undefined,
      });
      printDatabases([created]);
    });

  databases
    .command('update')
    .addArgument(idArgument('<id>'))
    .description('Change a database; options left out keep their value')
    .option('--name <name>', 'unique name')
    .option('--host <host>', 'server host')
    .option('--port <port>', 'port', Number)
    .option('--database <database>', 'database to back up')
    .option('--user <user>', 'user to connect as')
    .option('--password', 'ask for the password, or read it from stdin')
    .addOption(
      new Option('--clear-password', 'remove the stored password').conflicts(
        'password',
      ),
    )
    .addOption(engineOption())
    .addOption(sslModeOption())
    .action(async (id: string, options: DatabaseOptions) => {
      const password = options.password ? await readPassword() : undefined;
      const updated = await daemon.updateDatabase(id, {
        ...toConnection(options),
        name: options.name,
        password: options.clearPassword ? null : password,
      });
      printDatabases([updated]);
    });

  databases
    .command('remove')
    .addArgument(idArgument('<id>'))
    .description('Remove a database from the list')
    .action(async (id: string) => {
      await daemon.deleteDatabase(id);
      console.log('Database removed.');
    });

  return databases;
}
