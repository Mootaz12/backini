import { useState } from 'react';
import type { ClientResponse } from '@backini/shared/api';
import { AddButton, DetailPage } from '@/components';
import { useConnection } from '@/features/settings/hooks';
import { isAdminOnly } from '@/helpers/bridge.error';
import { CLIENTS_NOTE } from '../constants';
import { useClients } from '../hooks';
import type { NewToken } from '../types';
import { ClientForm } from './ClientForm';
import { ClientsTable } from './ClientsTable';
import { NewTokenDialog } from './NewTokenDialog';
import { RemoveClientDialog } from './RemoveClientDialog';
import '../clients.css';

export function ClientsPage() {
  const { data: connection } = useConnection();
  const { data: clients, error, isPending } = useClients();
  const [isAdding, setIsAdding] = useState(false);
  const [created, setCreated] = useState<NewToken>();
  const [removed, setRemoved] = useState<ClientResponse>();
  /* Gives the focus back to the add button. */
  const [focusKey, setFocusKey] = useState(0);

  if (isPending || isAdminOnly(error)) {
    return (
      <DetailPage title="Clients" note={CLIENTS_NOTE}>
        <p className="detail-page-empty">
          {isPending
            ? 'Loading…'
            : 'Only an admin client can manage the clients.'}
        </p>
      </DetailPage>
    );
  }

  return (
    <DetailPage title="Clients" note={CLIENTS_NOTE}>
      {isAdding ? (
        <ClientForm
          onCreated={(token) => {
            setIsAdding(false);
            setCreated(token);
          }}
          onClose={() => {
            setIsAdding(false);
            setFocusKey((key) => key + 1);
          }}
        />
      ) : (
        <AddButton focusKey={focusKey} onClick={() => setIsAdding(true)}>
          Add a client
        </AddButton>
      )}
      {error ? (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      ) : (
        <ClientsTable
          clients={clients}
          ownFingerprint={connection?.clientFingerprint}
          onRemove={setRemoved}
        />
      )}
      {created && (
        <NewTokenDialog
          {...created}
          onClose={() => {
            setCreated(undefined);
            setFocusKey((key) => key + 1);
          }}
        />
      )}
      {removed && (
        <RemoveClientDialog
          client={removed}
          onRemoved={() => {
            setRemoved(undefined);
            setFocusKey((key) => key + 1);
          }}
          onClose={() => setRemoved(undefined)}
        />
      )}
    </DetailPage>
  );
}
