import { QueryClient } from '@tanstack/react-query';
import type { DaemonSession } from '../types';

/** With its own cache: late answers for a former one are lost with it. */
export const createSession = (): DaemonSession => ({
  startedAt: performance.now(),
  // Calls work offline, and a failure shows at once.
  queryClient: new QueryClient({
    defaultOptions: {
      queries: { retry: false, networkMode: 'always' },
      mutations: { networkMode: 'always' },
    },
  }),
});
