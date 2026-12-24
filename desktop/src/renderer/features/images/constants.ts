import { DaemonEvent } from '@backup-manager/shared';

/** Read again when either changes. */
export const IMAGES_QUERY_KEY = [
  DaemonEvent.Backups,
  DaemonEvent.Databases,
  'test-images',
];
