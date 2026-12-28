import { useState } from 'react';
import type { Page } from './types';

/** One page of these rows; goes to the page of the one just added. */
export function usePage<T extends { id: string }>(
  rows: T[],
  pageSize: number,
  addedId?: string,
): Page<T> {
  const [chosen, setPage] = useState(1);
  const [seenId, setSeenId] = useState<string>();
  const added = rows.findIndex(({ id }) => id === addedId);
  if (added >= 0 && addedId !== seenId) {
    setSeenId(addedId);
    setPage(Math.floor(added / pageSize) + 1);
  }
  // The last rows can be removed meanwhile.
  const page = Math.min(chosen, Math.max(1, Math.ceil(rows.length / pageSize)));
  const shown = rows.slice((page - 1) * pageSize, page * pageSize);
  return { page, shown, setPage };
}
