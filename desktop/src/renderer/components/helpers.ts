import type { KeyboardEvent } from 'react';

/** Escape closes the open list, not the form around it. */
export function keepEscapeInOpenList(e: KeyboardEvent<HTMLSelectElement>) {
  if (e.key === 'Escape' && e.currentTarget.matches(':open')) {
    e.stopPropagation();
  }
}
