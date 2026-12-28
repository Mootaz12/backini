import { useState, type SubmitEvent } from 'react';
import { CLIENT_NAME_MAX_LENGTH } from '@backup-manager/shared';
import type { ClientResponse } from '@backup-manager/shared/api';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import { isAdminOnly } from '@/helpers/bridge.error';
import { useClients, useCreateToken } from '../hooks';
import type { ConnectionProps } from '../types';
import { ClientsTable } from './ClientsTable';
import { NewTokenDialog } from './NewTokenDialog';
import { RemoveClientDialog } from './RemoveClientDialog';

export function ClientsSection({ connection }: ConnectionProps) {
  const { data: clients, error, isPending } = useClients();
  const [name, setName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [removed, setRemoved] = useState<ClientResponse>();
  const create = useCreateToken();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate({ name: name.trim(), isAdmin });
  };

  const closeToken = () => {
    create.reset();
    setName('');
    setIsAdmin(false);
  };

  if (isPending) return <p className="detail-page-empty">Loading…</p>;
  if (isAdminOnly(error)) {
    return (
      <p className="detail-page-note">
        Only an admin client can manage the clients.
      </p>
    );
  }

  return (
    <>
      {error ? (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      ) : (
        <ClientsTable
          connection={connection}
          clients={clients}
          onRemove={setRemoved}
        />
      )}
      <form
        className="settings-connection"
        aria-label="Add a client"
        onSubmit={submit}
      >
        <Field
          label="Name"
          required
          placeholder="My laptop"
          maxLength={CLIENT_NAME_MAX_LENGTH}
          hint="Who will use the token: each app and each CLI needs its own."
          value={name}
          onChange={setName}
        />
        <Field
          label="Can manage clients"
          type={FieldType.Checkbox}
          value={isAdmin}
          onChange={setIsAdmin}
        />
        {create.error && (
          <p className="detail-page-error" role="alert">
            {create.error.message}
          </p>
        )}
        <Button
          type="submit"
          variant={ButtonVariant.Primary}
          disabled={!name.trim()}
          isBusy={create.isPending}
        >
          Add client
        </Button>
      </form>
      {create.data && (
        <NewTokenDialog
          name={create.variables.name}
          token={create.data.token}
          onClose={closeToken}
        />
      )}
      {removed && (
        <RemoveClientDialog
          client={removed}
          onClose={() => setRemoved(undefined)}
        />
      )}
    </>
  );
}
