import { useState } from 'react';
import type { DatabaseResponse } from '@backup-manager/shared/api';
import { Button, ButtonVariant } from '@/components';
import { useDatabases } from '../hooks';
import { DaemonStatus } from './DaemonStatus';
import { DatabaseForm } from './DatabaseForm';
import { DatabasesList } from './DatabasesList';
import { LoadError } from './LoadError';
import '../databases.css';

export function DatabasesPage() {
  const { data: databases, error, isPending, refetch } = useDatabases();
  const [isAdding, setIsAdding] = useState(false);
  const [edited, setEdited] = useState<DatabaseResponse>();
  const isFormOpen = isAdding || Boolean(edited);

  const openForm = (database?: DatabaseResponse) => {
    setIsAdding(!database);
    setEdited(database);
  };

  const closeForm = () => {
    setIsAdding(false);
    setEdited(undefined);
  };

  const addButton = (
    <Button variant={ButtonVariant.Primary} onClick={() => openForm()}>
      Add a database
    </Button>
  );

  return (
    <div className="databases-page" data-form-open={isFormOpen}>
      <main>
        <header className="databases-header">
          <div>
            <h1>Databases</h1>
            <DaemonStatus isPending={isPending} isReachable={!error} />
          </div>
          {Boolean(databases?.length) && addButton}
        </header>
        {error && (
          <LoadError message={error.message} onRetry={() => void refetch()} />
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
            onEdit={openForm}
            onRemoved={(id) => id === edited?.id && closeForm()}
          />
        )}
      </main>
      {isFormOpen && (
        <aside>
          <DatabaseForm
            key={edited?.id ?? 'new'}
            database={edited}
            onClose={closeForm}
          />
        </aside>
      )}
    </div>
  );
}
