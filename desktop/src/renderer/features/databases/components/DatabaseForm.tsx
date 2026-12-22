import { useState, type FormEvent } from 'react';
import {
  DATABASE_HOST_MAX_LENGTH,
  DATABASE_NAME_MAX_LENGTH,
  DATABASE_PASSWORD_MAX_LENGTH,
  POSTGRES_IDENTIFIER_MAX_LENGTH,
} from '@backup-manager/shared';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import { ENGINE_OPTIONS, SSL_MODE_OPTIONS } from '../constants';
import { toFormValues, withEngine } from '../helpers';
import { useSaveDatabase } from '../hooks';
import type { DatabaseFormProps, DatabaseFormValues } from '../types';

export function DatabaseForm({ database, onClose }: DatabaseFormProps) {
  const [values, setValues] = useState(() => toFormValues(database));
  const save = useSaveDatabase(database?.id);

  const change = (patch: Partial<DatabaseFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(values, { onSuccess: onClose });
  };

  return (
    <form
      className="database-form"
      aria-labelledby="database-form-title"
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <h2 id="database-form-title">
        {database ? `Edit ${database.name}` : 'New database'}
      </h2>
      <Field
        label="Name"
        required
        autoFocus
        placeholder="Shop production"
        maxLength={DATABASE_NAME_MAX_LENGTH}
        value={values.name}
        onChange={(name) => change({ name })}
      />
      <Field
        label="Engine"
        type={FieldType.Select}
        options={ENGINE_OPTIONS}
        value={values.engine}
        onChange={(engine) => setValues(withEngine(values, engine))}
      />
      <div className="database-form-server">
        <Field
          label="Host"
          required
          maxLength={DATABASE_HOST_MAX_LENGTH}
          value={values.host}
          onChange={(host) => change({ host })}
        />
        <Field
          label="Port"
          type={FieldType.Number}
          required
          min={1}
          max={65535}
          value={values.port}
          onChange={(port) => change({ port })}
        />
      </div>
      <Field
        label="Database"
        required
        maxLength={POSTGRES_IDENTIFIER_MAX_LENGTH}
        value={values.databaseName}
        onChange={(databaseName) => change({ databaseName })}
      />
      <Field
        label="User"
        required
        maxLength={POSTGRES_IDENTIFIER_MAX_LENGTH}
        value={values.username}
        onChange={(username) => change({ username })}
      />
      <Field
        label="Password"
        type={FieldType.Password}
        maxLength={DATABASE_PASSWORD_MAX_LENGTH}
        disabled={values.clearPassword}
        placeholder={
          database?.hasPassword ? 'Leave empty to keep it' : 'Optional'
        }
        value={values.password}
        onChange={(password) => change({ password })}
      />
      {database?.hasPassword && (
        <Field
          label="Remove the saved password"
          type={FieldType.Checkbox}
          value={values.clearPassword}
          onChange={(clearPassword) => change({ clearPassword })}
        />
      )}
      <Field
        label="SSL encryption"
        type={FieldType.Radio}
        options={SSL_MODE_OPTIONS}
        value={values.sslMode}
        onChange={(sslMode) => change({ sslMode })}
      />
      {save.error && (
        <p className="databases-error" role="alert">
          {save.error.message}
        </p>
      )}
      <div className="databases-actions">
        <Button
          type="submit"
          variant={ButtonVariant.Primary}
          disabled={save.isPending}
        >
          {database ? 'Save changes' : 'Add database'}
        </Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
