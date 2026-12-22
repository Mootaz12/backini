import { Command } from 'commander';
import { DaemonClient, DaemonError } from '@backup-manager/shared/client';
import { databasesCommand } from './commands/databases.command';

const program = new Command('backup-manager')
  .description('Manage the databases to back up')
  .addCommand(databasesCommand(new DaemonClient(process.env.DAEMON_URL)));

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof DaemonError ? error.message : error);
  process.exitCode = 1;
});
