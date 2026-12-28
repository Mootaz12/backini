import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SaveScheduleRequest } from '@backini/shared/api';
import { unwrap } from '@/helpers/bridge.helper';
import { SCHEDULES_QUERY_KEY } from './constants';

export const useSchedules = () =>
  useQuery({
    queryKey: SCHEDULES_QUERY_KEY,
    queryFn: () => unwrap(window.backini.listSchedules()),
  });

/** Adds the database's schedule, or changes it. */
export function useSaveSchedule(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveScheduleRequest) =>
      unwrap(window.backini.saveSchedule(databaseId, body)),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY }),
  });
}

export function usePauseSchedule(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isPaused: boolean) =>
      unwrap(window.backini.pauseSchedule(databaseId, isPaused)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY }),
  });
}

export function useRemoveSchedule(databaseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(window.backini.removeSchedule(databaseId)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY }),
  });
}
