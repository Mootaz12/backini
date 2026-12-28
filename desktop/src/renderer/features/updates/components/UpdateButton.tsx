import { useState } from 'react';
import { Button, ButtonVariant } from '@/components';
import { useNewVersion } from '../hooks';
import { UpdateDialog } from './UpdateDialog';
import '../updates.css';

/** Only there when a newer version is. */
export function UpdateButton() {
  const { data: version } = useNewVersion();
  const [isOpen, setIsOpen] = useState(false);
  if (!version) return null;

  return (
    <>
      <Button variant={ButtonVariant.Primary} onClick={() => setIsOpen(true)}>
        {`Update to ${version}`}
      </Button>
      {isOpen && (
        <UpdateDialog version={version} onClose={() => setIsOpen(false)} />
      )}
    </>
  );
}
