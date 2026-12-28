import { Button } from './Button';
import { ButtonVariant, type AddButtonProps } from './types';

/** Mounts again with a new `focusKey`, which takes the focus. */
export function AddButton({ focusKey, onClick, children }: AddButtonProps) {
  return (
    <Button
      key={focusKey}
      autoFocus={focusKey > 0}
      variant={ButtonVariant.Primary}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
