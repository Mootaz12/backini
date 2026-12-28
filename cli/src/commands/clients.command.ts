import { Command } from 'commander';
import { TOKEN_MINUTES } from '@backup-manager/shared';
import type { DaemonClient } from '@backup-manager/shared/client';
import { findClient } from '../helpers/client.helper';
import { printClients } from '../helpers/print.helper';

export function clientsCommand(daemon: DaemonClient): Command {
  const clients = new Command('clients').description(
    'Manage the apps and CLIs that can use the daemon, as an admin',
  );

  clients
    .command('list')
    .description('List the clients, oldest first')
    .action(async () => printClients(await daemon.listClients()));

  clients
    .command('add')
    .argument('<name>', 'who will use the token, like "My laptop"')
    .option('--admin', 'can manage the clients too')
    .description('Make a token for a new client')
    .action(async (name: string, { admin }: { admin?: boolean }) => {
      const body = { name, isAdmin: Boolean(admin) };
      const { token } = await daemon.createToken(body);
      console.error(`Works once, for ${TOKEN_MINUTES} minutes:`);
      console.log(token);
    });

  clients
    .command('remove')
    .argument('<name>')
    .description('Remove a client, and disconnect it at once')
    .action(async (name: string) => {
      const { id } = await findClient(daemon, name);
      await daemon.removeClient(id);
      console.log('Client removed.');
    });

  return clients;
}
