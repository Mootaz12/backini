import { isLocalUrl } from '@backini/shared';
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
        You&apos;ll be asked for your computer&apos;s password, then the app and
        the daemon will restart. Save your changes first, or you&apos;ll lose
        them.
      </p>
      {!seesBackups && (
        <p>
          If this computer&apos;s daemon is running a backup, it will be
          interrupted.
        </p>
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
