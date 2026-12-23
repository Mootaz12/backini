import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { ButtonVariant, type DialogProps } from './types';
import './dialog.css';

/** A popup over the page; Escape closes it. */
export function Dialog({
  title,
  onClose,
  isBusy,
  children,
  actions,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  /** Closing while still in the page gives the focus back to the opener. */
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  /* In the body, so a hidden page can't hide an open modal. */
  return createPortal(
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      closedby={isBusy ? 'none' : 'closerequest'}
      onCancel={onClose}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <div className="dialog-actions">
        {actions ?? (
          <Button variant={ButtonVariant.Primary} onClick={onClose}>
            OK
          </Button>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
