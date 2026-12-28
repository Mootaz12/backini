import { Button, ButtonVariant, Dialog } from '@/components';
import { useRemoveClient } from '../hooks';
import type { RemoveClientDialogProps } from '../types';

export function RemoveClientDialog({
  client: { id, name },
  onRemoved,
  onClose,
}: RemoveClientDialogProps) {
  const remove = useRemoveClient();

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
            Remove client
          </Button>
        </>
      }
    >
      <p>It is disconnected at once, and needs a new token to come back.</p>
      {remove.error && (
        <p className="detail-page-error" role="alert">
          {remove.error.message}
        </p>
      )}
    </Dialog>
  );
}
