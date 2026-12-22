import { useState } from 'react';
import { DATABASE_ENGINES } from '@backup-manager/shared';
import { Button, ButtonVariant } from '@/components';
import { SSL_MODE_TEXTS } from '../constants';
import { connectionOf } from '../helpers';
import { useDeleteDatabase } from '../hooks';
import type { DatabaseRowProps } from '../types';

export function DatabaseRow({
  database,
  isEdited,
  onEdit,
  onRemoved,
}: DatabaseRowProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const remove = useDeleteDatabase();
  const { id, name } = database;

  return (
    <li className="database-row" data-edited={isEdited}>
      <div className="database-row-text">
        <h2>{name}</h2>
        <p className="database-row-connection">{connectionOf(database)}</p>
        <p className="database-row-details">
          {DATABASE_ENGINES[database.engine].label}
          {' · '}
          {database.hasPassword ? 'Password saved' : 'No password'}
          {' · '}
          {SSL_MODE_TEXTS[database.sslMode].summary}
        </p>
        {remove.error && (
          <p className="databases-error" role="alert">
            {remove.error.message}
          </p>
        )}
      </div>
      {isConfirming ? (
        <div className="databases-actions" role="group" aria-label="Confirm">
          <span>Remove from the list?</span>
          <Button
            variant={ButtonVariant.Danger}
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(id, { onSuccess: () => onRemoved(id) })
            }
          >
            Remove
          </Button>
          <Button autoFocus onClick={() => setIsConfirming(false)}>
            Keep
          </Button>
        </div>
      ) : (
        <div className="databases-actions">
          <Button
            variant={ButtonVariant.Quiet}
            aria-label={`Edit ${name}`}
            onClick={() => onEdit(database)}
          >
            Edit
          </Button>
          <Button
            variant={ButtonVariant.Quiet}
            aria-label={`Remove ${name}`}
            onClick={() => setIsConfirming(true)}
          >
            Remove
          </Button>
        </div>
      )}
    </li>
  );
}
