import type { ComponentType } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import type { DatabaseResponse } from '@backup-manager/shared/api';

/** What the app knows of the daemon it is connected to. */
export interface DaemonSession {
  startedAt: number;
  queryClient: QueryClient;
}

/** A page about all databases. */
export interface OpenList {
  Page: ComponentType<{ onBack: () => void }>;
}

/** A page about one database. */
export interface OpenPage {
  Page: ComponentType<{ database: DatabaseResponse; onBack: () => void }>;
  databaseId: string;
}
