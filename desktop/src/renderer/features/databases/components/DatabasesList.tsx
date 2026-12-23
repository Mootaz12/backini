import { useLatestHealthChecks } from '../hooks';
import type { DatabasesListProps } from '../types';
import { DatabaseRow } from './DatabaseRow';

export function DatabasesList({
  databases,
  editedId,
  ...actions
}: DatabasesListProps) {
  const { data: checks, error } = useLatestHealthChecks();

  return (
    <>
      {error && (
        <p className="databases-error" role="alert">
          The health checks can’t be loaded: {error.message}
        </p>
      )}
      <ul className="databases-list">
        {databases.map((database) => (
          <DatabaseRow
            key={database.id}
            database={database}
            health={
              checks &&
              (checks.find((check) => check.databaseId === database.id) ?? null)
            }
            isEdited={database.id === editedId}
            {...actions}
          />
        ))}
      </ul>
    </>
  );
}
