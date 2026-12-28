import { useState } from 'react';
import { filterDatabases } from '@backini/shared';
import type { DatabaseResponse } from '@backini/shared/api';
import { Button, ButtonVariant, FilterBar } from '@/components';
import { ALL_DATABASES } from '../constants';
import { usableFilter } from '../helpers';
import { useDatabases, useIsSavingDatabase } from '../hooks';
import type { DatabasesPageProps } from '../types';
import { DatabaseFilterFields } from './DatabaseFilterFields';
import { DatabaseForm } from './DatabaseForm';
import { DatabasesList } from './DatabasesList';
import { LoadError } from './LoadError';
import { RemoveDatabaseDialog } from './RemoveDatabaseDialog';
import '../databases.css';

export function DatabasesPage({
  onShowTags,
  onShowSettings,
  onShowHealth,
  onShowBackups,
}: DatabasesPageProps) {
  const { data: databases, error, refetch } = useDatabases();
  const [isAdding, setIsAdding] = useState(false);
  const [editedId, setEditedId] = useState<string>();
  const [addedId, setAddedId] = useState<string>();
  const [removedId, setRemovedId] = useState<string>();
  const [chosen, setFilter] = useState(ALL_DATABASES);
  const filter = usableFilter(databases, chosen);
  const shown = filterDatabases(databases ?? [], filter);
  /* Gone once a loaded list no longer has it, which closes the form. */
  const edited = databases?.find(({ id }) => id === editedId);
  const removed = databases?.find(({ id }) => id === removedId);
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

  const changeFilter = (changed: typeof ALL_DATABASES) => {
    setFilter(changed);
    setAddedId(undefined);
  };

  const showSaved = ({ id }: DatabaseResponse) => {
    if (!edited) {
      setFilter(ALL_DATABASES);
      setAddedId(id);
    }
    closeForm();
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
          <h1>Databases</h1>
          {Boolean(databases?.length) && addButton}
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
          <FilterBar
            isFiltered={Boolean(filter.name || filter.tag)}
            onClear={() => changeFilter(ALL_DATABASES)}
          >
            <DatabaseFilterFields
              databases={databases ?? []}
              filter={filter}
              onChange={changeFilter}
            />
          </FilterBar>
        )}
        {!error && Boolean(databases?.length) && !shown.length && (
          <p className="databases-empty">No databases match.</p>
        )}
        {!error && Boolean(shown.length) && (
          <DatabasesList
            key={`${filter.tag} ${filter.name}`}
            databases={shown}
            editedId={edited?.id}
            addedId={addedId}
            isSaving={isSaving}
            onShowHealth={onShowHealth}
            onShowBackups={onShowBackups}
            onEdit={openForm}
            onRemove={({ id }) => setRemovedId(id)}
          />
        )}
        {removed && (
          <RemoveDatabaseDialog
            key={removed.id}
            database={removed}
            onClose={() => setRemovedId(undefined)}
          />
        )}
      </main>
      {isFormOpen && (
        <aside>
          <DatabaseForm
            key={edited?.id ?? 'new'}
            database={edited}
            onShowTags={onShowTags}
            onSaved={showSaved}
            onClose={closeForm}
          />
        </aside>
      )}
    </div>
  );
}
