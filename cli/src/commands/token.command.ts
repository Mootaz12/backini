import { Command } from 'commander';
import { TOKEN_MINUTES } from '@backup-manager/shared';
import { runDaemon } from '../helpers/daemon.helper';

export function tokenCommand(): Command {
  return new Command('token')
    .argument('<name>', 'who will use it, like "My laptop"')
    .option('--admin', 'can manage the clients, as the first one can')
    .description(
      `Make a token on the computer of the daemon; it works once, for ${TOKEN_MINUTES} minutes`,
    )
    .action((name: string, { admin }: { admin?: boolean }) =>
      runDaemon(['token', ...(admin ? ['--admin'] : []), '--', name]),
    );
}
