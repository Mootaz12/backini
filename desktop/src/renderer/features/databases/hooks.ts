import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { PrepareBackupToolRequest } from '@backini/shared/api';
import { unwrap } from '@/helpers/bridge.helper';
import { changedFields } from '@/helpers/changes.helper';
import {
  BACKUP_TOOL_QUERY_KEY,
  DATABASES_QUERY_KEY,
  DEFAULT_FOLDER_QUERY_KEY,
  HEALTH_QUERY_KEY,
  SAVE_DATABASE_MUTATION_KEY,
} from './constants';
import { toRequest } from './helpers';
import type { DatabaseFormValues, DatabaseRemoval } from './types';

export const useDatabases = () =>
  useQuery({
    queryKey: DATABASES_QUERY_KEY,
    queryFn: () => unwrap(window.backini.listDatabases()),
  });

/** The last health check of each database. */
export const useLatestHealthChecks = () =>
  useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: () => unwrap(window.backini.listLatestHealthChecks()),
  });

/** Adds a database, or edits the one with `id`, opened with `initial`. */
export function useSaveDatabase(initial: DatabaseFormValues, id?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SAVE_DATABASE_MUTATION_KEY,
    mutationFn: (values: DatabaseFormValues) =>
      unwrap(
        id
          ? window.backini.updateDatabase(
              id,
              changedFields(toRequest(values), toRequest(initial)),
            )
          : window.backini.createDatabase(toRequest(values)),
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
          ? window.backini.testSavedConnection(id, body)
          : window.backini.testConnection(body),
      );
    },
  });

/** What backs up a server; downloaded when it is missing. */
export const useBackupTool = ({
  engine,
  serverMajor,
  serverVersion,
}: PrepareBackupToolRequest) =>
  useQuery({
    queryKey: [...BACKUP_TOOL_QUERY_KEY, engine, serverVersion],
    queryFn: () =>
      unwrap(
        window.backini.prepareBackupTool({
          engine,
          serverMajor,
          serverVersion,
        }),
      ),
    retry: false,
    refetchOnWindowFocus: false,
  });

/** Where backups go without a chosen folder. */
export const useDefaultFolder = () =>
  useQuery({
    queryKey: DEFAULT_FOLDER_QUERY_KEY,
    queryFn: () => unwrap(window.backini.getDefaultFolder()),
  });

/** Opens the system's own window; null when the user cancels. */
export const useChooseFile = () =>
  useMutation({
    mutationFn: (current: string) => unwrap(window.backini.chooseFile(current)),
  });

/** Opens the system's own window; null when the user cancels. */
export const useChooseFolder = () =>
  useMutation({
    mutationFn: (current: string) =>
      unwrap(window.backini.chooseFolder(current)),
  });

export function useRemoveDatabase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, removeBackups }: DatabaseRemoval) =>
      unwrap(window.backini.removeDatabase(id, removeBackups)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: DATABASES_QUERY_KEY }),
  });
}
