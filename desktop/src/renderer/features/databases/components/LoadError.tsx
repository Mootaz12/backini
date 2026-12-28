import { Button } from '@/components';
import type { LoadErrorProps } from '../types';

export function LoadError({
  message,
  onRetry,
  onShowSettings,
}: LoadErrorProps) {
  return (
    <div className="databases-notice" role="alert">
      <h2>The databases can’t be loaded</h2>
      <p>{message}</p>
      <div className="databases-actions">
        <Button onClick={onRetry}>Retry</Button>
        <Button onClick={onShowSettings}>Open settings</Button>
      </div>
    </div>
  );
}
