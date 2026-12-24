import { useEffect } from 'react';
import { type QueryFilters, useQueryClient } from '@tanstack/react-query';

/** Reads again what the daemon says has changed. */
export function useDaemonEvents(): void {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      window.backupManager.onDaemonEvent((event) => {
        const filter: QueryFilters = {
          predicate: ({ queryKey }) => queryKey.includes(event),
        };
        // A first read still going on would answer without the change.
        void queryClient
          .cancelQueries(filter)
          .then(() => queryClient.invalidateQueries(filter));
      }),
    [queryClient],
  );
}
