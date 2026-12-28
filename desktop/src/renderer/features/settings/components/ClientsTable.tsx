import dayjs from 'dayjs';
import { MINUTE_FORMAT } from '@backup-manager/shared';
import { Button, ButtonVariant, DataTable } from '@/components';
import type { ClientsTableProps } from '../types';

export function ClientsTable({
  clients,
  connection,
  onRemove,
}: ClientsTableProps) {
  return (
    <DataTable
      label="Clients"
      columns={['Client', 'Role', 'Last used', 'Actions']}
      rows={clients.map((client) => ({
        id: client.id,
        cells: [
          client.name,
          client.isAdmin ? 'Admin' : 'Normal',
          dayjs(client.lastUsedAt).format(MINUTE_FORMAT),
          client.fingerprint === connection.clientFingerprint ? (
            'This app'
          ) : (
            <Button
              variant={ButtonVariant.Danger}
              aria-label={`Remove ${client.name}`}
              onClick={() => onRemove(client)}
            >
              Remove
            </Button>
          ),
        ],
      }))}
    />
  );
}
