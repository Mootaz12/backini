import { ButtonVariant, type ButtonProps } from './types';
import './button.css';

export function Button({
  variant = ButtonVariant.Default,
  type = 'button',
  isBusy,
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className="button"
      data-variant={variant}
      aria-disabled={isBusy || undefined}
      /* Also stops the submit that Enter in an input makes. */
      onClick={isBusy ? (e) => e.preventDefault() : onClick}
    />
  );
}
