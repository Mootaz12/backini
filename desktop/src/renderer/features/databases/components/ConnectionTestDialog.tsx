import { Dialog } from '@/components';
import type { ConnectionTestDialogProps } from '../types';

export function ConnectionTestDialog({
  result,
  onClose,
}: ConnectionTestDialogProps) {
  return (
    <Dialog title="Connection test" onClose={onClose}>
      <p className="connection-test-success">
        Connected ({result.durationMs} ms)
      </p>
      <dl className="connection-test-details">
        <dt>Server</dt>
        <dd>{result.serverVersion}</dd>
      </dl>
    </Dialog>
  );
}
