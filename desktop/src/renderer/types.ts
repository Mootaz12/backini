import type { ComponentType, ReactNode } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import type { DatabaseResponse } from '@backini/shared/api';

/** What the app knows of the daemon it is connected to. */
export interface DaemonSession {
  startedAt: number;
  queryClient: QueryClient;
}

export enum Section {
  Databases = 'Databases',
  Backups = 'All backups',
  Tags = 'Tags',
  Images = 'Images',
  Clients = 'Clients',
  Settings = 'Settings',
}

/** A page about one database. */
export interface OpenPage {
  Page: ComponentType<{ database: DatabaseResponse; onBack: () => void }>;
  databaseId: string;
}

export interface SidebarProps {
  children?: ReactNode;
}

export interface NavigationProps {
  current: Section;
  /** Can't be left meanwhile. */
  isBusy: boolean;
  onOpen: (section: Section) => void;
}
