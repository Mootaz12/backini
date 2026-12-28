import { TOKEN_MINUTES } from '@backup-manager/shared';
import { Button, ButtonVariant, Dialog } from '@/components';
import { useCopyText } from '../hooks';
import type { NewTokenDialogProps } from '../types';

export function NewTokenDialog({ name, token, onClose }: NewTokenDialogProps) {
  const copy = useCopyText();

  return (
    <Dialog
      title={`Token of ${name}`}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button
            variant={ButtonVariant.Primary}
            onClick={() => copy.mutate(token)}
          >
            Copy
          </Button>
        </>
      }
    >
      <p>
        {`Copy it now: it won’t be shown again. It works once, for ${TOKEN_MINUTES} minutes.`}
      </p>
      <code className="settings-token">{token}</code>
      <p className="detail-page-note" role="status">
        {copy.isSuccess && 'Copied.'}
      </p>
      {copy.error && (
        <p className="detail-page-error" role="alert">
          {copy.error.message}
        </p>
      )}
    </Dialog>
  );
}
