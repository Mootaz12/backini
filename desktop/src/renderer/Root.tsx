import { useEffect, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import { createSession } from './helpers/session.helper';

/** Another daemon gets a new app: nothing of the former one stays. */
export function Root() {
  const [{ queryClient, startedAt }, setSession] = useState(createSession);

  useEffect(
    () =>
      window.backupManager.onConnectionChanged(() =>
        setSession(createSession()),
      ),
    [],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <App key={startedAt} />
    </QueryClientProvider>
  );
}
