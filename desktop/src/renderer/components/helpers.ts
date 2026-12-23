import type { FocusEvent, KeyboardEvent, ToggleEvent } from 'react';
import { TIME_PATTERN } from './constants';

/** Escape closes the open list, not the form around it. */
export function keepEscapeInOpenList(e: KeyboardEvent<HTMLSelectElement>) {
  if (e.key === 'Escape' && e.currentTarget.matches(':open')) {
    e.stopPropagation();
  }
}

export const isTime = (value: string): boolean =>
  new RegExp(`^(?:${TIME_PATTERN})$`).test(value);

/** Enter and Escape close the popup, not the form around it. */
export function closeOnEnter(e: KeyboardEvent<HTMLElement>) {
  if (e.key === 'Escape') e.stopPropagation();
  if (e.key !== 'Enter') return;
  e.preventDefault();
  e.currentTarget.hidePopover();
}

export function closeOnLeave(e: FocusEvent<HTMLElement>) {
  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
    e.currentTarget.hidePopover();
  }
}

export function focusChosen(e: ToggleEvent<HTMLElement>) {
  if (e.newState !== 'open') return;
  const popup = e.currentTarget;
  const chosen = popup.querySelector<HTMLInputElement>('input:checked');
  (chosen ?? popup.querySelector('input'))?.focus();
}
