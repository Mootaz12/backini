import { Button, Dialog } from '@/components';
import { useBackupTool } from '../hooks';
import type { ConnectionTestDialogProps } from '../types';

export function ConnectionTestDialog({
  result,
  onClose,
}: ConnectionTestDialogProps) {
  const tool = useBackupTool(result);

  return (
    <Dialog title="Connection test" onClose={onClose}>
      <p className="connection-test-success">
        Connected ({result.durationMs} ms)
      </p>
      <dl className="connection-test-details">
        <dt>Server</dt>
        <dd>{result.serverVersion}</dd>
        <dt>Backup tool</dt>
        <dd role="status">
          {tool.isFetching
            ? 'Getting it ready…'
            : (tool.data?.name ?? 'Not available')}
        </dd>
      </dl>
      {tool.error && (
        <p className="databases-error" role="alert">
          {tool.error.message}
        </p>
      )}
      {!tool.data && tool.errorUpdateCount > 0 && (
        <Button isBusy={tool.isFetching} onClick={() => void tool.refetch()}>
          Try again
        </Button>
      )}
    </Dialog>
  );
}
