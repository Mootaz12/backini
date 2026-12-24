import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SaveScheduleRequest } from '@backup-manager/shared/api';
import { unwrap } from '@/helpers/bridge.helper';
import { SCHEDULES_QUERY_KEY } from './constants';

export const useSchedules = () =>
  useQuery({
    queryKey: SCHEDULES_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listSchedules()),
  });

/** Adds the database's schedule, or changes it. */
export function useSaveSchedule(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveScheduleRequest) =>
      unwrap(window.backupManager.saveSchedule(databaseId, body)),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY }),
  });
}

export function usePauseSchedule(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isPaused: boolean) =>
      unwrap(window.backupManager.pauseSchedule(databaseId, isPaused)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY }),
  });
}

export function useRemoveSchedule(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(window.backupManager.removeSchedule(databaseId)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY }),
  });
}
