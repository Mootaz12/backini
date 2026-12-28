import { useState } from 'react';
import type { DatabaseResponse } from '@backup-manager/shared/api';
import { Button, ButtonVariant } from '@/components';
import { isClientUnknown } from '@/helpers/bridge.error';
import { useDatabases, useIsSavingDatabase } from '../hooks';
import type { DatabasesPageProps } from '../types';
import { DaemonStatus } from './DaemonStatus';
import { DatabaseForm } from './DatabaseForm';
import { DatabasesList } from './DatabasesList';
import { LoadError } from './LoadError';
import '../databases.css';

export function DatabasesPage({
  onShowAllBackups,
  onShowTags,
  onShowImages,
  onShowSettings,
  onShowHealth,
  onShowBackups,
}: DatabasesPageProps) {
  const { data: databases, error, isPending, refetch } = useDatabases();
  const [isAdding, setIsAdding] = useState(false);
  const [editedId, setEditedId] = useState<string>();
  /* Gone once a loaded list no longer has it, which closes the form. */
  const edited = databases?.find(({ id }) => id === editedId);
  const isSaving = useIsSavingDatabase();
  const isFormOpen = isAdding || Boolean(edited);

  const openForm = (database?: DatabaseResponse) => {
    setIsAdding(!database);
    setEditedId(database?.id);
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditedId(undefined);
  };

  const addButton = (
    <Button
      variant={ButtonVariant.Primary}
      disabled={isSaving}
      onClick={() => openForm()}
    >
      Add a database
    </Button>
  );

  return (
    <div className="databases-page" data-form-open={isFormOpen}>
      <main>
        <header className="databases-header">
          <div>
            <h1>Databases</h1>
            <DaemonStatus
              isPending={isPending}
              isReachable={!error}
              isUnknown={isClientUnknown(error)}
            />
          </div>
          <div className="databases-actions">
            <Button onClick={onShowAllBackups}>All backups</Button>
            <Button onClick={onShowTags}>Tags</Button>
            <Button onClick={onShowImages}>Images</Button>
            <Button onClick={onShowSettings}>Settings</Button>
            {Boolean(databases?.length) && addButton}
          </div>
        </header>
        {error && (
          <LoadError
            message={error.message}
            onRetry={() => void refetch()}
            onShowSettings={onShowSettings}
          />
        )}
        {!error && databases?.length === 0 && (
          <div className="databases-notice">
            <h2>No databases yet</h2>
            <p>Add the databases you want to back up.</p>
            {addButton}
          </div>
        )}
        {!error && Boolean(databases?.length) && (
          <DatabasesList
            databases={databases ?? []}
            editedId={edited?.id}
            isSaving={isSaving}
            onShowHealth={onShowHealth}
            onShowBackups={onShowBackups}
            onEdit={openForm}
          />
        )}
      </main>
      {isFormOpen && (
        <aside>
          <DatabaseForm
            key={edited?.id ?? 'new'}
            database={edited}
            onShowTags={onShowTags}
            onClose={closeForm}
          />
        </aside>
      )}
    </div>
  );
}
