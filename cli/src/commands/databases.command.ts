import { Command, Option } from 'commander';
import {
  BACKUPS_KEPT,
  BackupOutcome,
  type DatabaseFilter,
  failureOf,
  filterDatabases,
  HEALTH_CHECKS_KEPT_DAYS,
  HealthCheckStatus,
  outcomeOf,
} from '@backini/shared';
import type { BackupsQuery, HealthChecksQuery } from '@backini/shared/api';
import { DaemonError, type DaemonClient } from '@backini/shared/client';
import { BACKUP_FOLDER_HELP, DATABASE_HELP } from '../constants';
import { waitForBackups } from '../helpers/backup.helper';
import { toRangeEnd, toRangeStart, toTime } from '../helpers/date.helper';
import {
  backupFormatOption,
  engineOption,
  hasConnection,
  idArgument,
  noTestRestoreOption,
  sslModeOption,
  testRestoreOption,
  toConnection,
} from '../helpers/option.helper';
import {
  printBackups,
  printFailures,
  printConnectionTest,
  printDatabases,
  printHealth,
  printHealthChecks,
  printSchedules,
} from '../helpers/print.helper';
import { readPassword } from '../helpers/password.helper';
import { toPrintable } from '../helpers/text.helper';
import { toCron, toDays } from '../helpers/schedule.helper';
import { findTag } from '../helpers/tag.helper';
import type {
  BackupsOptions,
  DatabaseOptions,
  RemoveOptions,
  RequiredOptions,
  ScheduleOptions,
} from '../types';

export function databasesCommand(daemon: DaemonClient): Command {
  const databases = new Command('databases')
    .alias('db')
    .description('Manage the databases');

  databases
    .command('list')
    .description('List the databases, newest first')
    .option('--name <text>', 'only those with this in their name')
    .option('--tag <name>', 'only those with this tag')
    .action(async (filter: DatabaseFilter) => {
      if (filter.tag) await findTag(daemon, filter.tag);
      const registered = await daemon.listDatabases();
      const shown = filterDatabases(registered, filter);
      if (registered.length && !shown.length) {
        console.log('No databases match.');
        return;
      }
      printDatabases(shown);
      const { folder } = await daemon.getDefaultFolder();
      console.log(`Default backup folder: ${folder}`);
    });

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
    .option('--database <database>', DATABASE_HELP)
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
            'error: give the id of a database, or --host, --database and --user, or --engine sqlite and --database',
          );
        }
        const password = options.password ? await readPassword() : undefined;
        const result =
          !id && hasConnection(options)
            ? await daemon.testConnection({
                ...toConnection(options),
                password,
              })
            : await daemon.testSavedConnection(id!, {
                ...toConnection(options),
                password,
              });
        printConnectionTest(result);
        const { name } = await daemon.prepareBackupTool({
          engine: result.engine,
          serverMajor: result.serverMajor,
          serverVersion: result.serverVersion,
        });
        console.log(`Backup tool: ${name}`);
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
    .command('backup')
    .addArgument(idArgument('<id>'))
    .description('Back up a database now, and wait until it is done and tested')
    .action(async (id: string) => {
      const started = await daemon.startBackup(id);
      const backups = await waitForBackups(daemon, id, started);
      printBackups(backups);
      const failures = backups.flatMap((backup) => failureOf(backup) ?? []);
      if (failures.length) throw new DaemonError(failures.join('\n'));
    });

  databases
    .command('backups')
    .addArgument(idArgument('[id]'))
    .description(
      `List the backups of all databases or of one, newest first (the last ${BACKUPS_KEPT} of each format are kept)`,
    )
    .addOption(
      new Option(
        '--status <status>',
        'only these, restore test included',
      ).choices(Object.values(BackupOutcome)),
    )
    .option('--name <text>', 'only of databases with this in their name')
    .option('--tag <name>', 'only of databases with this tag')
    .action(
      async (
        id: string | undefined,
        options: BackupsOptions,
        command: Command,
      ) => {
        const { status, name, tag } = options;
        if (id && (name || tag)) {
          command.error('error: --name and --tag do not go with an id');
        }
        if (tag) await findTag(daemon, tag);
        const [registered, backups] = await Promise.all([
          id ? undefined : daemon.listDatabases(),
          id ? daemon.listBackups(id) : daemon.listAllBackups(),
        ]);
        const ids = filterDatabases(registered ?? [], { name, tag }).map(
          (database) => database.id,
        );
        const shown = backups.filter(
          (backup) =>
            (!status || outcomeOf(backup) === status) &&
            (!(name || tag) || ids.includes(backup.databaseId)),
        );
        if (backups.length && (name || tag) && !shown.length) {
          console.log('No backups match.');
          return;
        }
        if (status && !shown.length) {
          console.log(`No ${status} backups.`);
          return;
        }
        printBackups(shown, registered);
      },
    );

  databases
    .command('failures')
    .description('List the failed backups of all databases, newest first')
    .option('--since <date>', 'from this local date', toRangeStart)
    .action(async (query: BackupsQuery) => {
      const [registered, backups] = await Promise.all([
        daemon.listDatabases(),
        daemon.listAllBackups(query),
      ]);
      printFailures(registered, backups.filter(failureOf));
    });

  databases
    .command('schedule')
    .addArgument(idArgument('[id]'))
    .description('Show the scheduled backups, or set when one is made')
    .addOption(
      new Option('--at <time>', 'with an id: every day at this local time')
        .argParser(toTime)
        .conflicts('cron'),
    )
    .option('--except <days>', 'with --at: not on these, like sat,sun', toDays)
    .option('--cron <expression>', 'with an id: like "0 3 * * 1-5"')
    .addOption(
      new Option('--pause', 'with an id: stop until resumed').conflicts([
        'resume',
        'remove',
      ]),
    )
    .addOption(
      new Option('--resume', 'with an id: start again').conflicts('remove'),
    )
    .addOption(
      new Option('--remove', 'with an id: remove the schedule').conflicts([
        'at',
        'cron',
      ]),
    )
    .action(
      async (
        id: string | undefined,
        options: ScheduleOptions,
        command: Command,
      ) => {
        if (!id && Object.keys(options).length) {
          command.error('error: give the id of a database');
        }
        const cron = toCron(options, command);
        if (id && options.remove) {
          await daemon.removeSchedule(id);
          console.log('Schedule removed.');
          return;
        }
        if (id && cron !== undefined) await daemon.saveSchedule(id, { cron });
        if (id && (options.pause || options.resume)) {
          await daemon.pauseSchedule(id, Boolean(options.pause));
        }
        const [schedules, registered] = await Promise.all([
          daemon.listSchedules(),
          id
            ? daemon.getDatabase(id).then((one) => [one])
            : daemon.listDatabases(),
        ]);
        printSchedules(
          schedules.filter(({ databaseId }) => !id || databaseId === id),
          registered,
        );
      },
    );

  databases
    .command('add')
    .description('Add a database, once the daemon can log in to it')
    .requiredOption('--name <name>', 'unique name')
    .option('--host <host>', 'server host')
    .option('--port <port>', "port (default: the engine's usual one)", Number)
    .requiredOption('--database <database>', DATABASE_HELP)
    .option('--user <user>', 'user to connect as')
    .option('--password', 'ask for the password, or read it from stdin')
    .requiredOption('--tag <name>', 'see "tags list"; part of the backup names')
    .addOption(engineOption())
    .addOption(sslModeOption())
    .addOption(backupFormatOption())
    .option('--backup-folder <folder>', BACKUP_FOLDER_HELP)
    .addOption(testRestoreOption())
    .addOption(noTestRestoreOption())
    .action(async (options: DatabaseOptions & RequiredOptions) => {
      const tag = await findTag(daemon, options.tag);
      const created = await daemon.createDatabase({
        ...toConnection(options),
        name: options.name,
        tagId: tag.id,
        backupFormat: options.backupFormat,
        testRestore: options.testRestore,
        backupFolder: options.backupFolder,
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
    .option('--database <database>', DATABASE_HELP)
    .option('--user <user>', 'user to connect as')
    .option('--password', 'ask for the password, or read it from stdin')
    .addOption(
      new Option('--clear-password', 'remove the stored password').conflicts(
        'password',
      ),
    )
    .option('--tag <name>', 'see "tags list"; part of the backup names')
    .addOption(engineOption())
    .addOption(sslModeOption())
    .addOption(backupFormatOption())
    .option('--backup-folder <folder>', BACKUP_FOLDER_HELP)
    .addOption(testRestoreOption())
    .addOption(noTestRestoreOption())
    .action(async (id: string, options: DatabaseOptions) => {
      const tag = options.tag ? await findTag(daemon, options.tag) : undefined;
      const password = options.password ? await readPassword() : undefined;
      const updated = await daemon.updateDatabase(id, {
        ...toConnection(options),
        name: options.name,
        tagId: tag?.id,
        backupFormat: options.backupFormat,
        testRestore: options.testRestore,
        backupFolder: options.backupFolder,
        password: options.clearPassword ? null : password,
      });
      printDatabases([updated]);
    });

  databases
    .command('remove')
    .addArgument(idArgument('<id>'))
    .description('Remove a database from the list')
    .option('--remove-backups', 'remove its backup files too')
    .action(async (id: string, { removeBackups }: RemoveOptions) => {
      const backups = await daemon.listBackups(id);
      const files = backups.flatMap(({ location }) => location ?? []);
      await daemon.removeDatabase(id, removeBackups);
      console.log('Database removed.');
      if (!files.length) return;
      if (removeBackups) {
        console.log(`Backups removed: ${files.length}.`);
      } else {
        console.log(toPrintable(`Backups kept:\n${files.join('\n')}`));
      }
    });

  return databases;
}
