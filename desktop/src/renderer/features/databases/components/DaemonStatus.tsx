import { isClientUnknown } from '@/helpers/bridge.error';
import { useDatabases } from '../hooks';

export function DaemonStatus() {
  const { error, isPending } = useDatabases();
  if (isPending) return <p className="daemon-status">Connecting…</p>;
  const failure = isClientUnknown(error)
    ? 'App not recognised'
    : 'Daemon not reachable';
  return (
    <p className="daemon-status" data-reachable={!error} role="status">
      {error ? failure : 'Daemon connected'}
    </p>
  );
}
