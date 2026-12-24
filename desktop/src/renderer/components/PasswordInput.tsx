import { useState } from 'react';
import { Button } from './Button';
import { ButtonVariant, type PasswordInputProps } from './types';

export function PasswordInput({ disabled, ...props }: PasswordInputProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <div className="field-with-icon">
      <input
        {...props}
        className="field-control"
        type={isShown && !disabled ? 'text' : 'password'}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
      />
      <Button
        variant={ButtonVariant.Icon}
        aria-label={isShown ? 'Hide the password' : 'Show the password'}
        disabled={disabled}
        onClick={() => setIsShown(!isShown)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
          <circle cx="8" cy="8" r="2" />
          {isShown && <path d="M2.5 13.5l11-11" />}
        </svg>
      </Button>
    </div>
  );
}
