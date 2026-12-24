import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import { changedFields } from '@/helpers/changes.helper';
import { SAVE_TAG_MUTATION_KEY, TAGS_QUERY_KEY } from './constants';
import type { TagFormValues } from './types';

export const useTags = () =>
  useQuery({
    queryKey: TAGS_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listTags()),
  });

/** Adds a tag, or edits the one with `id`, opened with `initial`. */
export function useSaveTag(initial: TagFormValues, id?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SAVE_TAG_MUTATION_KEY,
    mutationFn: (values: TagFormValues) =>
      unwrap(
        id
          ? window.backupManager.updateTag(id, changedFields(values, initial))
          : window.backupManager.createTag(values),
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: TAGS_QUERY_KEY }),
  });
}

export const useIsSavingTag = (): boolean =>
  useIsMutating({ mutationKey: SAVE_TAG_MUTATION_KEY }) > 0;

export function useRemoveTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(window.backupManager.removeTag(id)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: TAGS_QUERY_KEY }),
  });
}
