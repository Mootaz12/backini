import type { DatabasesListProps } from '../types';
import { DatabaseRow } from './DatabaseRow';

export function DatabasesList({
  databases,
  editedId,
  ...actions
}: DatabasesListProps) {
  return (
    <ul className="databases-list">
      {databases.map((database) => (
        <DatabaseRow
          key={database.id}
          database={database}
          isEdited={database.id === editedId}
          {...actions}
        />
      ))}
    </ul>
  );
}
