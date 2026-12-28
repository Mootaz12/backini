import { Button, ButtonVariant, CopyText, Dialog } from '@/components';
import type { NewTokenDialogProps } from '../types';

export function NewTokenDialog({ name, token, onClose }: NewTokenDialogProps) {
  return (
    <Dialog
      title={`Token of ${name}`}
      onClose={onClose}
      actions={
        <Button variant={ButtonVariant.Danger} onClick={onClose}>
          Close
        </Button>
      }
    >
      <p className="new-token-warning">Copy it now: it won’t be shown again.</p>
      <CopyText text={token} />
    </Dialog>
  );
}
