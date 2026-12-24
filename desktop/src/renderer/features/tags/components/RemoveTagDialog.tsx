import { Button, ButtonVariant, Dialog } from '@/components';
import { useRemoveTag } from '../hooks';
import type { RemoveTagDialogProps } from '../types';

export function RemoveTagDialog({
  tag: { id, name },
  onRemoved,
  onClose,
}: RemoveTagDialogProps) {
  const remove = useRemoveTag();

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
          <Button
            variant={ButtonVariant.Danger}
            isBusy={remove.isPending}
            /* A double-click on the row's "Remove" must not confirm. */
            onClick={(e) =>
              e.detail <= 1 && remove.mutate(id, { onSuccess: onRemoved })
            }
          >
            Remove tag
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
