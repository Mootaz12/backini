import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import { UPDATE_CHECK_MS, UPDATE_QUERY_KEY } from './constants';

/** The newer version, if any. */
export const useNewVersion = () =>
  useQuery({
    queryKey: UPDATE_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.findNewVersion()),
    staleTime: UPDATE_CHECK_MS,
    refetchInterval: UPDATE_CHECK_MS,
  });

/** The app restarts once it is installed. */
export const useUpdateApp = () =>
  useMutation({
    mutationFn: () => unwrap(window.backupManager.updateApp()),
  });
