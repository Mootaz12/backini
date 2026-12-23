import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import {
  DATABASES_QUERY_KEY,
  HEALTH_QUERY_KEY,
  SAVE_DATABASE_MUTATION_KEY,
} from './constants';
import { toChanges, toRequest } from './helpers';
import type { DatabaseFormValues } from './types';

export const useDatabases = () =>
  useQuery({
    queryKey: DATABASES_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listDatabases()),
  });

/** The last health check of each database. */
export const useLatestHealthChecks = () =>
  useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listLatestHealthChecks()),
  });

/** Adds a database, or edits the one with `id`, opened with `initial`. */
export function useSaveDatabase(initial: DatabaseFormValues, id?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SAVE_DATABASE_MUTATION_KEY,
    mutationFn: (values: DatabaseFormValues) =>
      unwrap(
        id
          ? window.backupManager.updateDatabase(id, toChanges(values, initial))
          : window.backupManager.createDatabase(toRequest(values)),
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: DATABASES_QUERY_KEY }),
  });
}

export const useIsSavingDatabase = (): boolean =>
  useIsMutating({ mutationKey: SAVE_DATABASE_MUTATION_KEY }) > 0;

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
