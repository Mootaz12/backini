import { Command } from 'commander';
import { DaemonClient, DaemonError } from '@backup-manager/shared/client';
import { databasesCommand } from './commands/databases.command';
import { imagesCommand } from './commands/images.command';
import { tagsCommand } from './commands/tags.command';

const daemon = new DaemonClient(process.env.DAEMON_URL);

const program = new Command('backup-manager')
  .description('Manage the databases to back up')
  .version(process.env.VERSION ?? 'dev')
  .addCommand(databasesCommand(daemon))
  .addCommand(tagsCommand(daemon))
  .addCommand(imagesCommand(daemon));

program.parseAsync().catch((error: unknown) => {
  if (error instanceof Error && error.name === 'ExitPromptError') {
    process.exitCode = 130;
    return;
  }
  console.error(error instanceof DaemonError ? error.message : error);
  process.exitCode = 1;
});
