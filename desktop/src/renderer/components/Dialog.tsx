import { useEffect, useId, useRef } from 'react';
import { Button } from './Button';
import { ButtonVariant, type DialogProps } from './types';
import './dialog.css';

/** A popup over the page; OK and Escape close it. */
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={onClose}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <Button variant={ButtonVariant.Primary} onClick={onClose}>
        OK
      </Button>
    </dialog>
  );
}
