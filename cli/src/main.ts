import { Command } from 'commander';
import { DaemonClient, DaemonError } from '@backup-manager/shared/client';
import { clientsCommand } from './commands/clients.command';
import { connectCommand } from './commands/connect.command';
import { databasesCommand } from './commands/databases.command';
import { imagesCommand } from './commands/images.command';
import { tagsCommand } from './commands/tags.command';
import { tokenCommand } from './commands/token.command';
import { updateCommand } from './commands/update.command';
import { lazyConnection } from './helpers/connection.helper';
import { toPrintable } from './helpers/text.helper';

const version = process.env.VERSION ?? 'dev';
const daemon = new DaemonClient(lazyConnection());

const program = new Command('backini')
  .description('Manage the databases to back up')
  .version(version)
  .addCommand(databasesCommand(daemon))
  .addCommand(tagsCommand(daemon))
  .addCommand(imagesCommand(daemon))
  .addCommand(clientsCommand(daemon))
  .addCommand(connectCommand())
  .addCommand(tokenCommand())
  .addCommand(updateCommand(version, daemon));

program.parseAsync().catch((error: unknown) => {
  if (error instanceof Error && error.name === 'ExitPromptError') {
    process.exitCode = 130;
    return;
  }
  console.error(
    error instanceof DaemonError ? toPrintable(error.message) : error,
  );
  process.exitCode = 1;
});
