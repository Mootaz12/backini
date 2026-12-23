import type { DaemonStatusProps } from '../types';

export function DaemonStatus({ isPending, isReachable }: DaemonStatusProps) {
  if (isPending) return <p className="daemon-status">Connecting…</p>;
  return (
    <p className="daemon-status" data-reachable={isReachable} role="status">
      {isReachable ? 'Daemon connected' : 'Daemon not reachable'}
    </p>
  );
}
