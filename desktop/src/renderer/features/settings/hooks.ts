import { useMutation, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import { CONNECTION_QUERY_KEY } from './constants';
import type { ConnectionFormValues } from './types';

export const useConnection = () =>
  useQuery({
    queryKey: CONNECTION_QUERY_KEY,
    queryFn: () => unwrap(window.backini.getConnection()),
  });

/** Another daemon replaces the whole app, this page included. */
export const useSaveConnection = () =>
  useMutation({
    mutationFn: (values: ConnectionFormValues) =>
      unwrap(window.backini.saveConnection(values)),
  });
