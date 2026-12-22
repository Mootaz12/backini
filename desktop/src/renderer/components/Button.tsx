import { ButtonVariant, type ButtonProps } from './types';
import './button.css';

export function Button({
  variant = ButtonVariant.Default,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button {...props} type={type} className="button" data-variant={variant} />
  );
}
