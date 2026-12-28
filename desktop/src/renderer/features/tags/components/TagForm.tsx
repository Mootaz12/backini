import { useState, type SubmitEvent } from 'react';
import { TAG_NAME_MAX_LENGTH, TAG_NAME_PATTERN } from '@backini/shared';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import { EMPTY_TAG_FORM } from '../constants';
import { useSaveTag } from '../hooks';
import type { TagFormProps, TagFormValues } from '../types';

export function TagForm({ tag, onSaved, onClose }: TagFormProps) {
  const [initial] = useState<TagFormValues>(
    tag ? { name: tag.name, color: tag.color } : EMPTY_TAG_FORM,
  );
  const [values, setValues] = useState(initial);
  const save = useSaveTag(initial, tag?.id);

  const change = (patch: Partial<TagFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(values, { onSuccess: onSaved });
  };

  return (
    <form
      className="detail-page-form"
      aria-label={tag ? `Edit ${tag.name}` : 'Add a tag'}
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Escape' && !save.isPending && onClose()}
    >
      <Field
        label="Name"
        required
        autoFocus
        placeholder="staging"
        pattern={TAG_NAME_PATTERN.source}
        title="Lowercase letters, digits and dashes"
        maxLength={TAG_NAME_MAX_LENGTH}
        value={values.name}
        onChange={(name) => change({ name })}
      />
      <Field
        label="Color"
        type={FieldType.Color}
        value={values.color}
        onChange={(color) => change({ color })}
      />
      <Button
        type="submit"
        variant={ButtonVariant.Primary}
        isBusy={save.isPending}
      >
        {tag ? 'Save changes' : 'Add tag'}
      </Button>
      <Button isBusy={save.isPending} onClick={onClose}>
        Cancel
      </Button>
      {save.error && (
        <p className="detail-page-error" role="alert">
          {save.error.message}
        </p>
      )}
    </form>
  );
}
