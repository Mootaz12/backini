import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import { BACKUPS_QUERY_KEY } from './constants';

export const useBackups = (databaseId: string) =>
  useQuery({
    queryKey: [...BACKUPS_QUERY_KEY, databaseId],
    queryFn: () => unwrap(window.backini.listBackups(databaseId)),
  });

/** Of all databases. */
export const useAllBackups = () =>
  useQuery({
    queryKey: BACKUPS_QUERY_KEY,
    queryFn: () => unwrap(window.backini.listAllBackups()),
  });

/** Ends once the backup is started, and listed as running. */
export function useStartBackup(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(window.backini.startBackup(databaseId)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: BACKUPS_QUERY_KEY }),
  });
}
