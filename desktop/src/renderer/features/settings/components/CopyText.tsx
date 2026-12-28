import { Button } from '@/components';
import { useCopyText } from '../hooks';
import type { CopyTextProps } from '../types';

export function CopyText({ text }: CopyTextProps) {
  const copy = useCopyText();

  return (
    <div className="settings-copy">
      <code>{text}</code>
      <Button onClick={() => copy.mutate(text)}>Copy</Button>
      <span className="detail-page-note" role="status">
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
