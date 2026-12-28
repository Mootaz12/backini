import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { CreateTokenRequest } from '@backini/shared/api';
import { unwrap } from '@/helpers/bridge.helper';
import { CLIENTS_QUERY_KEY, CREATE_TOKEN_MUTATION_KEY } from './constants';

export const useClients = () =>
  useQuery({
    queryKey: CLIENTS_QUERY_KEY,
    queryFn: () => unwrap(window.backini.listClients()),
  });

/** The client is listed once it has joined with the token. */
export const useCreateToken = () =>
  useMutation({
    mutationKey: CREATE_TOKEN_MUTATION_KEY,
    mutationFn: (body: CreateTokenRequest) =>
      unwrap(window.backini.createToken(body)),
    // The token is a secret: it is not kept.
    gcTime: 0,
  });

export const useIsCreatingToken = (): boolean =>
  useIsMutating({ mutationKey: CREATE_TOKEN_MUTATION_KEY }) > 0;

export function useRemoveClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(window.backini.removeClient(id)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEY }),
  });
}
