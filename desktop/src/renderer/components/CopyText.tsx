import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import { Button } from './Button';
import { ButtonVariant, type CopyTextProps } from './types';
import './copy-text.css';

export function CopyText({ text }: CopyTextProps) {
  const copy = useMutation({
    mutationFn: () => unwrap(window.backini.copyText(text)),
  });

  return (
    <div className="copy-text">
      <code>{text}</code>
      <Button variant={ButtonVariant.Primary} onClick={() => copy.mutate()}>
        Copy
      </Button>
      <span className="copy-text-done" role="status">
        {copy.isSuccess && 'Copied.'}
      </span>
      {copy.error && (
        <p className="detail-page-error" role="alert">
          {copy.error.message}
        </p>
      )}
    </div>
  );
}
