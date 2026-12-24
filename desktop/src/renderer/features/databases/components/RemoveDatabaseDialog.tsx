import type { MouseEvent } from 'react';
import { Button, ButtonVariant, Dialog } from '@/components';
import { isBackingUp } from '@/features/backups/helpers';
import { useBackups } from '@/features/backups/hooks';
import { folderOf } from '../helpers';
import { useDeleteDatabase } from '../hooks';
import type { RemoveDatabaseDialogProps } from '../types';

export function RemoveDatabaseDialog({
  database: { id, name },
  onClose,
}: RemoveDatabaseDialogProps) {
  const backups = useBackups(id);
  const remove = useDeleteDatabase();
  const locations = backups.data?.flatMap(({ location }) => location ?? []);
  const hasBackups = Boolean(locations?.length);
  const isRunning = isBackingUp(backups.data);
  const isBlocked = backups.isPending || isRunning || remove.isPending;
  const error = backups.error ?? remove.error;

  const removeOn = (deleteBackups: boolean) => (event: MouseEvent) => {
    // A double-click on the row's "Remove" must not confirm.
    if (event.detail <= 1) remove.mutate({ id, deleteBackups });
  };

  /* "Remove" stays last: it must not move under the pointer. */
  const removeButtons = (
    <>
      {hasBackups && (
        <Button
          variant={ButtonVariant.Danger}
          isBusy={isBlocked}
          onClick={removeOn(true)}
        >
          Remove and delete backups
        </Button>
      )}
      <Button
        variant={hasBackups ? ButtonVariant.Default : ButtonVariant.Danger}
        isBusy={isBlocked}
        onClick={removeOn(false)}
      >
        {hasBackups ? 'Remove, keep backups' : 'Remove'}
      </Button>
    </>
  );

  return (
    <Dialog
      title={`Remove ${name}?`}
      isBusy={remove.isPending}
      onClose={onClose}
      actions={
        <>
          <Button isBusy={remove.isPending} onClick={onClose}>
            Cancel
          </Button>
          {backups.error ? (
            <Button
              isBusy={backups.isFetching}
              onClick={() => void backups.refetch()}
            >
              Retry
            </Button>
          ) : (
            removeButtons
          )}
        </>
      }
    >
      <p>
        It leaves the list, with its health checks. The database itself is not
        touched.
      </p>
      {locations && hasBackups && (
        <p className="database-backups-folder">
          {locations.length === 1 ? '1 backup' : `${locations.length} backups`}{' '}
          in {folderOf(locations[0])}
        </p>
      )}
      {isRunning && (
        <p role="status">
          A backup is running or being tested. You can remove the database once
          it ends.
        </p>
      )}
      {error && (
        <p className="databases-error" role="alert">
          {error.message}
        </p>
      )}
    </Dialog>
  );
}
