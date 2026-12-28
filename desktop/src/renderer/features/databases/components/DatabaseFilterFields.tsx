import { Field, FieldType } from '@/components';
import { toTagOptions } from '../helpers';
import type { DatabaseFilterFieldsProps } from '../types';

export function DatabaseFilterFields({
  databases,
  filter,
  onChange,
}: DatabaseFilterFieldsProps) {
  return (
    <>
      <Field
        label="Find by name"
        value={filter.name}
        onChange={(name) => onChange({ ...filter, name })}
      />
      <Field
        label="Find by tag"
        type={FieldType.Select}
        options={toTagOptions(databases)}
        value={filter.tag}
        onChange={(tag) => onChange({ ...filter, tag })}
      />
    </>
  );
}
