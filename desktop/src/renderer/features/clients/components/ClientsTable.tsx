import dayjs from 'dayjs';
import { MINUTE_FORMAT, UNKNOWN } from '@backini/shared';
import { Button, ButtonVariant, DataTable } from '@/components';
import { CLIENTS_PAGE_SIZE } from '../constants';
import type { ClientsTableProps } from '../types';

export function ClientsTable({
  clients,
  ownFingerprint,
  onRemove,
}: ClientsTableProps) {
  return (
    <DataTable
      label="Clients"
      pageSize={CLIENTS_PAGE_SIZE}
      columns={[
        'Client',
        'Role',
        'Created at',
        'Created by',
        'Last used',
        'Actions',
      ]}
      rows={clients.map((client) => ({
        id: client.id,
        cells: [
          client.name,
          client.isAdmin ? 'Admin' : 'Normal',
          dayjs(client.createdAt).format(MINUTE_FORMAT),
          <span className="data-table-text">
            {client.createdBy ?? UNKNOWN}
          </span>,
          dayjs(client.lastUsedAt).format(MINUTE_FORMAT),
          client.fingerprint === ownFingerprint ? (
            'This app'
          ) : (
            <div className="data-table-actions">
              <Button
                variant={ButtonVariant.Danger}
                aria-label={`Remove ${client.name}`}
                onClick={() => onRemove(client)}
              >
                Remove
              </Button>
            </div>
          ),
        ],
      }))}
    />
  );
}
