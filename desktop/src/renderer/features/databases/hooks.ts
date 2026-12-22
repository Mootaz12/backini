import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DATABASES_QUERY_KEY, DATABASES_REFRESH_MS } from './constants';
import { toRequest, unwrap } from './helpers';
import type { DatabaseFormValues } from './types';

export const useDatabases = () =>
  useQuery({
    queryKey: DATABASES_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listDatabases()),
    refetchInterval: DATABASES_REFRESH_MS,
  });

/** Adds a database, or edits the one with `id`. */
export function useSaveDatabase(id?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: DatabaseFormValues) => {
      const body = toRequest(values);
      return unwrap(
        id
          ? window.backupManager.updateDatabase(id, body)
          : window.backupManager.createDatabase(body),
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: DATABASES_QUERY_KEY }),
  });
}

/** Tests the form's connection; `id` lets it use the saved password. */
export const useTestConnection = (id?: string) =>
  useMutation({
    mutationFn: (values: DatabaseFormValues) => {
      const body = toRequest(values);
      return unwrap(
        id
          ? window.backupManager.testSavedConnection(id, body)
          : window.backupManager.testConnection(body),
      );
    },
  });

export function useDeleteDatabase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(window.backupManager.deleteDatabase(id)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: DATABASES_QUERY_KEY }),
  });
}
