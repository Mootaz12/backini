import type { ComponentType } from 'react';
import type { DatabaseResponse } from '@backup-manager/shared/api';

/** A page about all databases. */
export interface OpenList {
  Page: ComponentType<{ onBack: () => void }>;
}

/** A page about one database. */
export interface OpenPage {
  Page: ComponentType<{ database: DatabaseResponse; onBack: () => void }>;
  databaseId: string;
}
