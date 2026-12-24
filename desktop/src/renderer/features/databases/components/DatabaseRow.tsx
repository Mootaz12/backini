import { useState } from 'react';
import { DATABASE_ENGINES } from '@backup-manager/shared';
import { Button, ButtonVariant, TagBadge } from '@/components';
import { SSL_MODE_TEXTS } from '../constants';
import { ENGINE_ICONS } from '../engine-icons.constants';
import { connectionOf, isFile } from '../helpers';
import type { DatabaseRowProps } from '../types';
import { HealthStatus } from './HealthStatus';
import { RemoveDatabaseDialog } from './RemoveDatabaseDialog';
import { ScheduleStatus } from './ScheduleStatus';

export function DatabaseRow({
  database,
  health,
  schedule,
  isEdited,
  isSaving,
  onShowHealth,
  onShowBackups,
  onEdit,
}: DatabaseRowProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const { name, tag } = database;

  return (
    <li className="database-row" data-edited={isEdited}>
      <svg
        className="database-row-icon"
        data-engine={database.engine}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d={ENGINE_ICONS[database.engine]} />
      </svg>
      <div className="database-row-text">
        <h2>
          {name} <TagBadge name={tag.name} color={tag.color} />
        </h2>
        <p className="database-row-connection">{connectionOf(database)}</p>
        <p className="database-row-details">
          {DATABASE_ENGINES[database.engine].label}
          {!isFile(database.engine) && (
            <>
              {' · '}
              {database.hasPassword ? 'Password saved' : 'No password'}
              {' · '}
              {SSL_MODE_TEXTS[database.sslMode].summary}
            </>
          )}
        </p>
        {health !== undefined && <HealthStatus health={health} />}
        {schedule && <ScheduleStatus schedule={schedule} />}
      </div>
      <div className="databases-actions">
        <Button
          aria-label={`Health checks of ${name}`}
          onClick={() => onShowHealth(database)}
        >
          Health checks
        </Button>
        <Button
          aria-label={`Backups of ${name}`}
          onClick={() => onShowBackups(database)}
        >
          Backups
        </Button>
        <Button
          aria-label={`Edit ${name}`}
          disabled={isSaving}
          onClick={() => onEdit(database)}
        >
          Edit
        </Button>
        <Button
          variant={ButtonVariant.Danger}
          aria-label={`Remove ${name}`}
          onClick={() => setIsRemoving(true)}
        >
          Remove
        </Button>
      </div>
      {isRemoving && (
        <RemoveDatabaseDialog
          database={database}
          onClose={() => setIsRemoving(false)}
        />
      )}
    </li>
  );
}
