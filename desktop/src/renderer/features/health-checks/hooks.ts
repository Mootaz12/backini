import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DaemonEvent } from '@backup-manager/shared';
import type { HealthChecksQuery } from '@backup-manager/shared/api';
import { unwrap } from '@/helpers/bridge.helper';

export const useHealthChecks = (databaseId: string, query: HealthChecksQuery) =>
  useQuery({
    queryKey: [DaemonEvent.HealthChecks, databaseId, query],
    queryFn: () =>
      unwrap(window.backupManager.listHealthChecks(databaseId, query)),
    placeholderData: keepPreviousData,
  });
