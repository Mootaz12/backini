import { SortOrder } from '@backini/nest-shared';

export const NEWEST_FIRST = { createdAt: SortOrder.Desc };
export const OLDEST_FIRST = { createdAt: SortOrder.Asc };
