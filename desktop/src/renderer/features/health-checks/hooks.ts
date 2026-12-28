import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DaemonEvent } from '@backini/shared';
import type { HealthChecksQuery } from '@backini/shared/api';
import { unwrap } from '@/helpers/bridge.helper';

export const useHealthChecks = (databaseId: string, query: HealthChecksQuery) =>
  useQuery({
    queryKey: [DaemonEvent.HealthChecks, databaseId, query],
    queryFn: () => unwrap(window.backini.listHealthChecks(databaseId, query)),
    placeholderData: keepPreviousData,
  });
