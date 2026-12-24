import { type ChangeEvent, useId } from 'react';
import { keepEscapeInOpenList } from './helpers';
import { PasswordInput } from './PasswordInput';
import { TimeInput } from './TimeInput';
import { FieldType, type FieldProps } from './types';
import './field.css';

/** Every form input, whatever its type. */
export function Field<T extends string>(props: FieldProps<T>) {
  const id = useId();
  const { label, disabled } = props;
  const chosen =
    'options' in props
      ? props.options.find(({ value }) => value === props.value)
      : undefined;
  const hint = props.hint ?? chosen?.hint;
  const hintId = hint && `${id}-hint`;
  const hintText = hint && (
    <p id={hintId} className="field-hint">
      {hint}
    </p>
  );

  switch (props.type) {
    case FieldType.Radio:
      return (
        <fieldset
          className="field"
          disabled={disabled}
          aria-describedby={hintId}
        >
          <legend>{label}</legend>
          <div className="field-options">
            {props.options.map((option) => (
              <label key={option.value} className="field-option">
                <input
                  type="radio"
                  name={id}
                  checked={option.value === props.value}
                  onChange={() => props.onChange(option.value)}
                />
                {option.label}
              </label>
            ))}
          </div>
          {hintText}
        </fieldset>
      );
    case FieldType.Checkbox:
      return (
        <div className="field">
          <label className="field-option">
            <input
              type="checkbox"
              checked={props.value}
              disabled={disabled}
              aria-describedby={hintId}
              onChange={(e) => props.onChange(e.target.checked)}
            />
            {label}
          </label>
          {hintText}
        </div>
      );
    case FieldType.Select:
      return (
        <div className="field">
          <label htmlFor={id}>{label}</label>
          <select
            id={id}
            className="field-control"
            value={props.value}
            disabled={disabled}
            aria-describedby={hintId}
            onChange={(e) => props.onChange(e.target.value as T)}
            onKeyDown={keepEscapeInOpenList}
          >
            {props.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {hintText}
        </div>
      );
    case FieldType.Time:
      return (
        <div className="field">
          <label htmlFor={id}>{label}</label>
          <TimeInput
            id={id}
            hintId={hintId}
            label={label}
            value={props.value}
            required={props.required}
            disabled={disabled}
            onChange={props.onChange}
          />
          {hintText}
        </div>
      );
    default: {
      const control = {
        id,
        value: props.value,
        required: props.required,
        disabled,
        autoFocus: props.autoFocus,
        placeholder: props.placeholder,
        maxLength: props.maxLength,
        pattern: props.pattern,
        title: props.title,
        min: props.min,
        max: props.max,
        'aria-describedby': hintId,
        onChange: (e: ChangeEvent<HTMLInputElement>) =>
          props.onChange(e.target.value),
      };
      return (
        <div className="field">
          <label htmlFor={id}>{label}</label>
          {props.type === FieldType.Password ? (
            <PasswordInput {...control} />
          ) : (
            <input {...control} className="field-control" type={props.type} />
          )}
          {hintText}
        </div>
      );
    }
  }
}
