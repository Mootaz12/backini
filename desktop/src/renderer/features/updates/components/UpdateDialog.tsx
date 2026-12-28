import { isLocalUrl } from '@backup-manager/shared';
import { Button, ButtonVariant, Dialog } from '@/components';
import { useAllBackups } from '@/features/backups/hooks';
import { useConnection } from '@/features/settings/hooks';
import { useUpdateApp } from '../hooks';
import type { UpdateDialogProps } from '../types';

export function UpdateDialog({ version, onClose }: UpdateDialogProps) {
  const update = useUpdateApp();
  const { data: connection } = useConnection();
  const backups = useAllBackups();
  /* The app only sees the backups of a daemon that knows it. */
  const seesBackups =
    backups.isSuccess && connection && isLocalUrl(connection.url);
  const isBusy = update.isPending || update.isSuccess;

  return (
    <Dialog
      title={`Update to ${version}?`}
      isBusy={isBusy}
      onClose={onClose}
      actions={
        <>
          <Button isBusy={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={ButtonVariant.Primary}
            isBusy={isBusy}
            onClick={() => update.mutate()}
          >
            Update
          </Button>
        </>
      }
    >
      <p>
        It asks for the password of this computer, then the app and the daemon
        restart. What you typed and did not save is lost.
      </p>
      {!seesBackups && (
        <p>A backup made by a daemon of this computer would be interrupted.</p>
      )}
      <p className="detail-page-note" role="status">
        {isBusy && 'Downloading and installing. This can take a few minutes…'}
      </p>
      {update.error && (
        <p className="detail-page-error" role="alert">
          {update.error.message}
        </p>
      )}
    </Dialog>
  );
}
