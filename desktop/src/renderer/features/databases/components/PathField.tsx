import { useId } from 'react';
import type { PathFieldProps } from '../types';

export function PathField({
  label,
  path,
  emptyText,
  isUnsaved,
  children,
}: PathFieldProps) {
  const statusId = useId();

  return (
    <fieldset className="field" aria-describedby={statusId}>
      <legend>{label}</legend>
      <div id={statusId} aria-live="polite">
        <p className="field-hint database-path">{path || emptyText}</p>
        {isUnsaved && <p className="database-path-unsaved">Not saved yet</p>}
      </div>
      <div className="databases-actions">{children}</div>
    </fieldset>
  );
}
