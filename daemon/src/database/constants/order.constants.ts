import { SortOrder } from '@backup-manager/nest-shared';

export const NEWEST_FIRST = { createdAt: SortOrder.Desc };
export const OLDEST_FIRST = { createdAt: SortOrder.Asc };
