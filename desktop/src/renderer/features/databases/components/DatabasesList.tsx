import { Pager, usePage } from '@/components';
import { useSchedules } from '@/features/schedules/hooks';
import { DATABASES_PAGE_SIZE } from '../constants';
import { useLatestHealthChecks } from '../hooks';
import type { DatabasesListProps } from '../types';
import { DatabaseRow } from './DatabaseRow';

export function DatabasesList({
  databases,
  editedId,
  addedId,
  ...actions
}: DatabasesListProps) {
  const { data: checks, error } = useLatestHealthChecks();
  const { data: schedules } = useSchedules();
  const { page, shown, setPage } = usePage(
    databases,
    DATABASES_PAGE_SIZE,
    addedId,
  );

  return (
    <>
      {error && (
        <p className="databases-error" role="alert">
          The health checks can’t be loaded: {error.message}
        </p>
      )}
      <ul className="databases-list">
        {shown.map((database) => (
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
      <Pager
        page={page}
        pageSize={DATABASES_PAGE_SIZE}
        total={databases.length}
        onChange={setPage}
      />
    </>
  );
}
