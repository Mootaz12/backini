import { Command, Option } from 'commander';
import { DatabaseEngine, SslMode } from '@backup-manager/shared';
import type { DaemonClient } from '@backup-manager/shared/client';
import { printConnectionTest, printDatabases } from '../helpers/print.helper';
import { readPassword } from '../helpers/password.helper';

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

export function databasesCommand(daemon: DaemonClient): Command {
  const databases = new Command('databases')
    .alias('db')
    .description('Manage the registered databases');

  databases
    .command('list')
    .description('List the databases, newest first')
    .action(async () => printDatabases(await daemon.listDatabases()));

  databases
    .command('get <id>')
    .description('Show a database')
    .action(async (id: string) =>
      printDatabases([await daemon.getDatabase(id)]),
    );

  databases
    .command('test [id]')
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
    .command('update <id>')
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
    .command('remove <id>')
    .description('Remove a database from the list')
    .action(async (id: string) => {
      await daemon.deleteDatabase(id);
      console.log('Database removed.');
    });

  return databases;
}
