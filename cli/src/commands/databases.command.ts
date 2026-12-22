import { Command, Option } from 'commander';
import { DatabaseEngine, SslMode } from '@backup-manager/shared';
import type { DaemonClient } from '@backup-manager/shared/client';
import { printDatabases } from '../helpers/print.helper';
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

type RequiredOptions = Required<
  Pick<DatabaseOptions, 'name' | 'host' | 'database' | 'user'>
>;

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
    .command('add')
    .description('Register a database')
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
        name: options.name,
        engine: options.engine,
        host: options.host,
        port: options.port,
        databaseName: options.database,
        username: options.user,
        sslMode: options.sslMode,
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
        name: options.name,
        engine: options.engine,
        host: options.host,
        port: options.port,
        databaseName: options.database,
        username: options.user,
        sslMode: options.sslMode,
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
