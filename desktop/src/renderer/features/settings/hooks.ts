import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTokenRequest } from '@backup-manager/shared/api';
import { unwrap } from '@/helpers/bridge.helper';
import { CLIENTS_QUERY_KEY, CONNECTION_QUERY_KEY } from './constants';
import type { ConnectionFormValues } from './types';

export const useConnection = () =>
  useQuery({
    queryKey: CONNECTION_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.getConnection()),
  });

/** Another daemon replaces the whole app, this page included. */
export const useSaveConnection = () =>
  useMutation({
    mutationFn: (values: ConnectionFormValues) =>
      unwrap(window.backupManager.saveConnection(values)),
  });

export const useClients = () =>
  useQuery({
    queryKey: CLIENTS_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listClients()),
  });

/** The client is listed once it has joined with the token. */
export const useCreateToken = () =>
  useMutation({
    mutationFn: (body: CreateTokenRequest) =>
      unwrap(window.backupManager.createToken(body)),
  });

export function useRemoveClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(window.backupManager.removeClient(id)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEY }),
  });
}

export const useCopyText = () =>
  useMutation({
    mutationFn: (text: string) => unwrap(window.backupManager.copyText(text)),
  });
