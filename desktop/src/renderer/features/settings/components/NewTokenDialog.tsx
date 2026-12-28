import { Button, Dialog } from '@/components';
import type { NewTokenDialogProps } from '../types';
import { CopyText } from './CopyText';

export function NewTokenDialog({ name, token, onClose }: NewTokenDialogProps) {
  return (
    <Dialog
      title={`Token of ${name}`}
      onClose={onClose}
      actions={<Button onClick={onClose}>Close</Button>}
    >
      <p>Copy it now: it won’t be shown again.</p>
      <CopyText text={token} />
    </Dialog>
  );
}
