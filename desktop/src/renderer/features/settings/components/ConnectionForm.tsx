import { useState, type SubmitEvent } from 'react';
import { TOKEN_MINUTES } from '@backup-manager/shared';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import { toFormValues } from '../helpers';
import { useSaveConnection } from '../hooks';
import type { ConnectionFormValues, ConnectionProps } from '../types';

export function ConnectionForm({ connection }: ConnectionProps) {
  const { isJoined } = connection;
  const [values, setValues] = useState(() => toFormValues(connection));
  const save = useSaveConnection();

  const change = (patch: Partial<ConnectionFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    save.reset();
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(values);
  };

  return (
    <form className="settings-connection" aria-label="Daemon" onSubmit={submit}>
      <Field
        label="Address"
        required
        placeholder="192.168.1.20:4310"
        value={values.address}
        onChange={(address) => change({ address })}
      />
      <Field
        label="Token"
        type={FieldType.Password}
        required={!isJoined}
        autoFocus={!isJoined}
        placeholder={
          isJoined ? 'Leave empty to stay with this daemon' : undefined
        }
        hint={`It works once, for ${TOKEN_MINUTES} minutes.`}
        value={values.token}
        onChange={(token) => change({ token })}
      />
      {save.error && (
        <p className="detail-page-error" role="alert">
          {save.error.message}
        </p>
      )}
      <p className="detail-page-note" role="status">
        {save.isPending && 'Connecting to the daemon…'}
        {save.isSuccess && 'Connected.'}
      </p>
      <Button
        type="submit"
        variant={ButtonVariant.Primary}
        isBusy={save.isPending}
      >
        {isJoined ? 'Save' : 'Connect'}
      </Button>
    </form>
  );
}
