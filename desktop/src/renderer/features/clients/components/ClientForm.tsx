import { useState, type SubmitEvent } from 'react';
import { CLIENT_NAME_MAX_LENGTH } from '@backini/shared';
import { Button, ButtonVariant, Field } from '@/components';
import { useCreateToken } from '../hooks';
import type { ClientFormProps } from '../types';

export function ClientForm({ onCreated, onClose }: ClientFormProps) {
  const [value, setValue] = useState('');
  const create = useCreateToken();
  const name = value.trim();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate(
      { name },
      { onSuccess: ({ token }) => onCreated({ name, token }) },
    );
  };

  return (
    <form
      className="detail-page-form"
      aria-label="Add a client"
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Escape' && !create.isPending && onClose()}
    >
      <Field
        label="Name"
        required
        autoFocus
        placeholder="My laptop"
        maxLength={CLIENT_NAME_MAX_LENGTH}
        value={value}
        onChange={setValue}
      />
      <Button
        type="submit"
        variant={ButtonVariant.Primary}
        disabled={!name}
        isBusy={create.isPending}
      >
        Add client
      </Button>
      <Button isBusy={create.isPending} onClick={onClose}>
        Cancel
      </Button>
      {create.error && (
        <p className="detail-page-error" role="alert">
          {create.error.message}
        </p>
      )}
    </form>
  );
}
