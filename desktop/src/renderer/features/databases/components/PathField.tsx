import { DATABASE_PATH_MAX_LENGTH } from '@backup-manager/shared';
import { Field } from '@/components';
import { PATH_HINT } from '../constants';
import type { PathFieldProps } from '../types';

/** A path on the daemon's computer: typed, or chosen on this one. */
export function PathField({
  label,
  path,
  emptyText,
  isUnsaved,
  required,
  onChange,
  children,
}: PathFieldProps) {
  return (
    <div className="database-path-field">
      <Field
        label={label}
        required={required}
        maxLength={DATABASE_PATH_MAX_LENGTH}
        hint={path ? PATH_HINT : (emptyText ?? PATH_HINT)}
        value={path}
        onChange={onChange}
      />
      <p className="database-path-unsaved" role="status">
        {isUnsaved && 'Not saved yet'}
      </p>
      <div className="databases-actions">{children}</div>
    </div>
  );
}
