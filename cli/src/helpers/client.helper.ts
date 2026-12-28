import type { ClientResponse } from '@backup-manager/shared/api';
import { DaemonError, type DaemonClient } from '@backup-manager/shared/client';

export async function findClient(
  daemon: DaemonClient,
  name: string,
): Promise<ClientResponse> {
  const clients = await daemon.listClients();
  const client = clients.find((one) => one.name === name);
  if (client) return client;
  const names = clients.map((one) => one.name).join(', ');
  throw new DaemonError(
    `No client is named "${name}". Clients: ${names || 'none'}`,
  );
}
