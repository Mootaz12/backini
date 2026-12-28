import type { DaemonStatusProps } from '../types';

export function DaemonStatus({
  isPending,
  isReachable,
  isUnknown,
}: DaemonStatusProps) {
  if (isPending) return <p className="daemon-status">Connecting…</p>;
  const failure = isUnknown ? 'App not recognised' : 'Daemon not reachable';
  return (
    <p className="daemon-status" data-reachable={isReachable} role="status">
      {isReachable ? 'Daemon connected' : failure}
    </p>
  );
}
