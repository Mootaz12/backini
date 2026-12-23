import { Button, ButtonVariant, Dialog } from '@/components';
import { useDeleteTag } from '../hooks';
import type { DeleteTagDialogProps } from '../types';

export function DeleteTagDialog({
  tag: { id, name },
  onDeleted,
  onClose,
}: DeleteTagDialogProps) {
  const remove = useDeleteTag();

  return (
    <Dialog
      title={`Delete ${name}?`}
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
            /* A double-click on the row's "Delete" must not confirm. */
            onClick={(e) =>
              e.detail <= 1 && remove.mutate(id, { onSuccess: onDeleted })
            }
          >
            Delete tag
          </Button>
        </>
      }
    >
      <p>Backups already made keep it in their name.</p>
      {remove.error && (
        <p className="detail-page-error" role="alert">
          {remove.error.message}
        </p>
      )}
    </Dialog>
  );
}
