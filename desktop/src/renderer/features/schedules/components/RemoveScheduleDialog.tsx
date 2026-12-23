import { Button, ButtonVariant, Dialog } from '@/components';
import { useDeleteSchedule } from '../hooks';
import type { RemoveScheduleDialogProps } from '../types';

export function RemoveScheduleDialog({
  databaseId,
  onClose,
}: RemoveScheduleDialogProps) {
  const remove = useDeleteSchedule(databaseId);

  return (
    <Dialog
      title="Remove the schedule?"
      isBusy={remove.isPending}
      onClose={onClose}
      actions={
        <>
          <Button isBusy={remove.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={ButtonVariant.Danger}
            isBusy={remove.isPending}
            /* A double-click on "Remove" must not confirm. */
            onClick={(e) => e.detail <= 1 && remove.mutate()}
          >
            Remove schedule
          </Button>
        </>
      }
    >
      <p>The backups already made are kept.</p>
      {remove.error && (
        <p className="detail-page-error" role="alert">
          {remove.error.message}
        </p>
      )}
    </Dialog>
  );
}
