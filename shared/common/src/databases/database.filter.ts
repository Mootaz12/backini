import type { DatabaseResponse } from '../api/databases/database.schemas';
import type { DatabaseFilter } from './database.types';

/** Any part of the name, and the exact tag. */
export function filterDatabases(
  databases: DatabaseResponse[],
  { name = '', tag }: DatabaseFilter,
): DatabaseResponse[] {
  const part = name.trim().toLowerCase();
  return databases.filter(
    (database) =>
      database.name.toLowerCase().includes(part) &&
      (!tag || database.tag.name === tag),
  );
}
