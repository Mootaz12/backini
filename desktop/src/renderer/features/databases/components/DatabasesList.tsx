import { useSchedules } from '@/features/schedules/hooks';
import { useLatestHealthChecks } from '../hooks';
import type { DatabasesListProps } from '../types';
import { DatabaseRow } from './DatabaseRow';

export function DatabasesList({
  databases,
  editedId,
  ...actions
}: DatabasesListProps) {
  const { data: checks, error } = useLatestHealthChecks();
  const { data: schedules } = useSchedules();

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
            schedule={schedules?.find(
              ({ databaseId }) => databaseId === database.id,
            )}
            isEdited={database.id === editedId}
            {...actions}
          />
        ))}
      </ul>
    </>
  );
}
