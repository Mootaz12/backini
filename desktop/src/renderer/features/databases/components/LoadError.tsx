import { Button } from '@/components';
import type { LoadErrorProps } from '../types';

export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div className="databases-notice" role="alert">
      <h2>The databases can’t be loaded</h2>
      <p>{message}</p>
      <p>
        Start it with <code>pnpm daemon</code>. This page reconnects by itself.
      </p>
      <Button onClick={onRetry}>Retry</Button>
    </div>
  );
}
