import { Button } from './Button';
import { HOURS, MINUTES, TIME_PATTERN } from './constants';
import { closeOnEnter, closeOnLeave, focusChosen, isTime } from './helpers';
import { ButtonVariant, type TimeInputProps } from './types';
import './time-input.css';

/** Typed, or picked in a popup; always 24 hours. */
export function TimeInput({
  id,
  hintId,
  label,
  value,
  onChange,
  ...props
}: TimeInputProps) {
  const popupId = `${id}-popup`;
  const [hour, minute] = isTime(value) ? value.padStart(5, '0').split(':') : [];
  const groups = [
    {
      name: 'Hour',
      values: HOURS,
      chosen: hour,
      choose: (next: string) => onChange(`${next}:${minute ?? '00'}`),
    },
    {
      name: 'Minute',
      values: MINUTES,
      chosen: minute,
      choose: (next: string) => onChange(`${hour ?? '00'}:${next}`),
    },
  ];

  return (
    <div className="field-with-icon time-input">
      <input
        {...props}
        id={id}
        className="field-control"
        inputMode="numeric"
        placeholder="03:00"
        maxLength={5}
        pattern={TIME_PATTERN}
        title="A time like 03:00 or 21:30"
        value={value}
        aria-describedby={hintId}
        onChange={(e) => onChange(e.target.value)}
      />
      <Button
        variant={ButtonVariant.Icon}
        aria-label="Choose a time"
        disabled={props.disabled}
        popoverTarget={popupId}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 4.5V8l2.5 1.5" />
        </svg>
      </Button>
      <div
        id={popupId}
        popover="auto"
        /* So that a click between the values does not leave it. */
        tabIndex={-1}
        role="dialog"
        aria-label={label}
        className="time-popup"
        onToggle={focusChosen}
        onKeyDown={closeOnEnter}
        onBlur={closeOnLeave}
      >
        {groups.map(({ name, values, chosen, choose }) => (
          <fieldset key={name}>
            <legend>{name}</legend>
            <div className="time-popup-values">
              {values.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={`${id}-${name}`}
                    checked={option === chosen}
                    onChange={() => choose(option)}
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
