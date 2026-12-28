import { DaemonEvent } from '@backini/shared';

/** Read again when either changes. */
export const IMAGES_QUERY_KEY = [
  DaemonEvent.Backups,
  DaemonEvent.Databases,
  'test-images',
];

export const IMAGES_PAGE_SIZE = 18;
